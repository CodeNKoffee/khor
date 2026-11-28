import AppKit
import CoreAudio
import Network

// MARK: - Cursor, clicks and idle time

/// Polls the cursor (no permission needed), watches clicks with a global
/// monitor, and reports idle time. Clicks only count when they land on the
/// bare desktop, not on a window, the Dock or the menu bar.
final class InputMonitor {
    var onMove: ((NSPoint) -> Void)?
    var onDesktopClick: ((NSPoint) -> Void)?
    var onIdle: ((Double) -> Void)?

    private var moveTimer: Timer?
    private var idleTimer: Timer?
    private var clickMonitor: Any?
    private var lastPoint = NSPoint(x: -1, y: -1)

    func start() {
        moveTimer = Timer.scheduledTimer(withTimeInterval: 1.0 / 30.0, repeats: true) { [weak self] _ in
            guard let self else { return }
            let p = NSEvent.mouseLocation
            if p != self.lastPoint { self.lastPoint = p; self.onMove?(p) }
        }
        idleTimer = Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { [weak self] _ in
            let anyInput = CGEventType(rawValue: ~UInt32(0))!
            let idle = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: anyInput)
            self?.onIdle?(idle)
        }
        clickMonitor = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown]) { [weak self] _ in
            let p = NSEvent.mouseLocation
            if InputMonitor.isBareDesktop(p) { self?.onDesktopClick?(p) }
        }
    }

    func stop() {
        moveTimer?.invalidate(); idleTimer?.invalidate()
        if let m = clickMonitor { NSEvent.removeMonitor(m) }
    }

    /// True when no ordinary window (layer >= 0) covers the point.
    static func isBareDesktop(_ p: NSPoint) -> Bool {
        guard let primary = NSScreen.screens.first else { return false }
        let cgPoint = CGPoint(x: p.x, y: primary.frame.maxY - p.y) // window list uses top-left origin
        let opts: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
        guard let list = CGWindowListCopyWindowInfo(opts, kCGNullWindowID) as? [[String: Any]] else { return false }
        for w in list {
            guard let layer = w[kCGWindowLayer as String] as? Int, layer >= 0,
                  let alpha = w[kCGWindowAlpha as String] as? Double, alpha > 0.01,
                  let b = w[kCGWindowBounds as String] as? NSDictionary,
                  let rect = CGRect(dictionaryRepresentation: b as CFDictionary) else { continue }
            if rect.contains(cgPoint) { return false }
        }
        return true
    }
}

// MARK: - Moods from the frontmost app and the microphone

final class MoodMonitor {
    static let defaults: [String: String] = [
        // Coding
        "com.microsoft.VSCode": "coding", "com.apple.dt.Xcode": "coding", "com.todesktop.230313mzl4w4u92": "coding",
        "dev.zed.Zed": "coding", "com.googlecode.iterm2": "coding", "com.apple.Terminal": "coding",
        "dev.warp.Warp-Stable": "coding", "com.mitchellh.ghostty": "coding", "com.sublimetext.4": "coding",
        "com.anthropic.claudefordesktop": "coding",
        // Chat
        "net.whatsapp.WhatsApp": "chat", "com.tinyspeck.slackmacgap": "chat", "com.hnc.Discord": "chat",
        "ru.keepcoder.Telegram": "chat", "com.apple.MobileSMS": "chat", "com.microsoft.teams2": "chat",
        // Music
        "com.spotify.client": "music",
        // Calls
        "us.zoom.xos": "call", "com.apple.FaceTime": "call",
        // Finder
        "com.apple.finder": "finder",
    ]

    var onChange: ((String) -> Void)?
    var override: String? { didSet { publish() } }
    private var map: [String: String]
    private var micMeansCall: Bool
    private var appMood = "default"
    private var micInUse = false
    private var micTimer: Timer?
    private var current = ""

    init(config: AppConfig) {
        map = MoodMonitor.defaults.merging(config.moods) { _, user in user }
        micMeansCall = config.micMeansCall
    }

    func start() {
        NSWorkspace.shared.notificationCenter.addObserver(forName: NSWorkspace.didActivateApplicationNotification, object: nil, queue: .main) { [weak self] n in
            let app = n.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication
            self?.appChanged(app?.bundleIdentifier)
        }
        appChanged(NSWorkspace.shared.frontmostApplication?.bundleIdentifier)
        micTimer = Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in
            guard let self else { return }
            let inUse = self.micMeansCall && MoodMonitor.defaultInputIsRunning()
            if inUse != self.micInUse { self.micInUse = inUse; self.publish() }
        }
    }

    private func appChanged(_ bundleID: String?) {
        guard let id = bundleID, id != Bundle.main.bundleIdentifier else { return }
        var mood = map[id]
        if mood == nil, id.hasPrefix("com.jetbrains.") { mood = "coding" }
        appMood = mood ?? "default"
        publish()
    }

    private func publish() {
        let mood = override ?? (micInUse ? "call" : appMood)
        if mood != current { current = mood; onChange?(mood) }
    }

    var mood: String { current }

    /// True while any app is recording from the default input device.
    static func defaultInputIsRunning() -> Bool {
        var device = AudioDeviceID(0)
        var size = UInt32(MemoryLayout<AudioDeviceID>.size)
        var addr = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyDefaultInputDevice,
                                              mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil, &size, &device) == noErr,
              device != 0 else { return false }
        var running: UInt32 = 0
        size = UInt32(MemoryLayout<UInt32>.size)
        addr.mSelector = kAudioDevicePropertyDeviceIsRunningSomewhere
        guard AudioObjectGetPropertyData(device, &addr, 0, nil, &size, &running) == noErr else { return false }
        return running != 0
    }
}

// MARK: - Local event listener for hooks (127.0.0.1 only)

/// Accepts `GET /event/<name>` on the loopback interface and passes the name on.
/// The khor-event helper calls this from shell, git and Claude Code hooks.
final class EventServer {
    var onEvent: ((String) -> Void)?
    private var listener: NWListener?
    private let queue = DispatchQueue(label: "khor.events")

    func start(port: UInt16) {
        let params = NWParameters.tcp
        params.requiredInterfaceType = .loopback
        params.allowLocalEndpointReuse = true
        guard let nwPort = NWEndpoint.Port(rawValue: port), let l = try? NWListener(using: params, on: nwPort) else {
            NSLog("Khor: could not listen on port \(port)")
            return
        }
        l.newConnectionHandler = { [weak self] c in self?.handle(c) }
        l.start(queue: queue)
        listener = l
    }

    private func handle(_ c: NWConnection) {
        c.start(queue: queue)
        c.receive(minimumIncompleteLength: 1, maximumLength: 4096) { [weak self] data, _, _, _ in
            var status = "404 Not Found"
            if let data, let text = String(data: data, encoding: .utf8),
               let line = text.split(separator: "\r\n").first {
                let parts = line.split(separator: " ")
                if parts.count >= 2, parts[1].hasPrefix("/event/") {
                    let name = String(parts[1].dropFirst("/event/".count))
                    let ok = !name.isEmpty && name.count <= 40 && name.allSatisfy { $0.isLetter || $0.isNumber || $0 == "-" }
                    if ok {
                        status = "200 OK"
                        DispatchQueue.main.async { self?.onEvent?(name.lowercased()) }
                    } else { status = "400 Bad Request" }
                }
            }
            let body = "\(status)\n"
            let resp = "HTTP/1.1 \(status)\r\nContent-Type: text/plain\r\nContent-Length: \(body.utf8.count)\r\nConnection: close\r\n\r\n\(body)"
            c.send(content: resp.data(using: .utf8), completion: .contentProcessed { _ in c.cancel() })
        }
    }

    func stop() { listener?.cancel() }
}
