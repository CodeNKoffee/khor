import AppKit
import ServiceManagement

final class AppDelegate: NSObject, NSApplicationDelegate, NSMenuDelegate {
    private var windows: [WallpaperWindow] = []
    private var handler: SchemeHandler!
    private var statusItem: NSStatusItem!
    private let sounds = SoundBoard()
    private let server = EventServer()
    private let tap = AudioTap()
    private let watch = SystemWatch()
    private var mouseTimer: Timer?
    private var lastMouse = NSPoint(x: -1, y: -1)
    private var paused = false
    private var errorStreak = 0

    private var longMemeAt: Int {
        get { let v = UserDefaults.standard.integer(forKey: "longMemeAt"); return v == 0 ? 4 : v }
        set { UserDefaults.standard.set(newValue, forKey: "longMemeAt") }
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        let web = Bundle.main.resourceURL!.appendingPathComponent("web", isDirectory: true)
        handler = SchemeHandler(root: web)
        buildWindows()
        NotificationCenter.default.addObserver(
            self, selector: #selector(screensChanged),
            name: NSApplication.didChangeScreenParametersNotification, object: nil)

        setupMenu()
        startMouse()
        NSEvent.addGlobalMonitorForEvents(matching: .leftMouseDown) { [weak self] _ in self?.globalClick() }

        watch.onApp = { [weak self] bundle, name in self?.broadcast("app", ["bundle": bundle, "name": name]) }
        watch.onMic = { [weak self] active in
            self?.sounds.quiet = active
            self?.broadcast("call", ["active": active])
        }
        watch.onIdle = { [weak self] seconds in self?.broadcast("idle", ["seconds": seconds], queue: false) }
        watch.onPower = { [weak self] battery in self?.broadcast("power", ["battery": battery]) }
        watch.start()

        tap.onLevels = { [weak self] bass, level in
            self?.broadcast("audio", ["bass": bass, "level": level], queue: false)
        }
        tap.start()

        server.onEvent = { [weak self] name in self?.handleEvent(name) }
        server.start()
    }

    func applicationWillTerminate(_ notification: Notification) {
        tap.stop()
    }

    // MARK: windows

    private func buildWindows() {
        windows.forEach { $0.orderOut(nil) }
        windows = NSScreen.screens.map { WallpaperWindow(screen: $0, handler: handler) }
        windows.forEach { $0.orderFront(nil) }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in self?.watch.resendAll() }
    }

    @objc private func screensChanged() {
        buildWindows()
    }

    private func broadcast(_ type: String, _ payload: [String: Any], queue: Bool = true) {
        windows.forEach { $0.send(type, payload, queueIfLoading: queue) }
    }

    // MARK: cursor

    private func startMouse() {
        let timer = Timer(timeInterval: 1.0 / 60.0, repeats: true) { [weak self] _ in self?.pollMouse() }
        RunLoop.main.add(timer, forMode: .common)
        mouseTimer = timer
    }

    private func pollMouse() {
        guard !paused else { return }
        let p = NSEvent.mouseLocation
        guard p != lastMouse else { return }
        lastMouse = p
        for w in windows {
            let f = w.targetScreen.frame
            let inside = f.contains(p)
            w.send("mouse", [
                "x": (p.x - f.minX) / f.width,
                "y": 1 - (p.y - f.minY) / f.height,
                "inside": inside,
            ], queueIfLoading: false)
        }
    }

    /// A click only feeds the fish when it lands on the bare desktop, not inside an app window.
    private func globalClick() {
        let p = NSEvent.mouseLocation
        guard isDesktop(at: p) else { return }
        for w in windows where w.targetScreen.frame.contains(p) {
            let f = w.targetScreen.frame
            w.send("click", ["x": (p.x - f.minX) / f.width, "y": 1 - (p.y - f.minY) / f.height])
        }
    }

    private func isDesktop(at p: NSPoint) -> Bool {
        guard let primary = NSScreen.screens.first else { return false }
        let point = CGPoint(x: p.x, y: primary.frame.height - p.y)
        let me = ProcessInfo.processInfo.processIdentifier
        guard let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID)
                as? [[String: Any]] else { return false }
        for info in list {
            guard let layer = info[kCGWindowLayer as String] as? Int, layer >= 0,
                  let pid = info[kCGWindowOwnerPID as String] as? Int32, pid != me,
                  let boundsDict = info[kCGWindowBounds as String] as? NSDictionary,
                  let bounds = CGRect(dictionaryRepresentation: boundsDict) else { continue }
            let alpha = info[kCGWindowAlpha as String] as? Double ?? 1
            if alpha > 0.05, bounds.contains(point) { return false }
        }
        return true
    }

    // MARK: dev events (Claude Code hooks, scripts)

    private func handleEvent(_ name: String) {
        switch name {
        case "done", "success":
            errorStreak = 0
            sounds.play("done", fallback: ["Glass", "Hero"])
            broadcast("dev", ["kind": "done"])
        case "waiting":
            sounds.play("waiting", fallback: ["Ping", "Ping"])
            broadcast("dev", ["kind": "waiting"])
        case "error":
            errorStreak += 1
            let long = errorStreak >= longMemeAt
            if long {
                sounds.play("error-long", fallback: ["Sosumi", "Basso", "Basso", "Submarine", "Basso", "Funk"])
            } else {
                let step = min(errorStreak, 3)
                let fallback = [["Funk"], ["Basso"], ["Basso", "Funk"]][step - 1]
                sounds.play("error-\(step)", fallback: fallback)
            }
            broadcast("dev", ["kind": "error", "streak": errorStreak, "long": long])
        case "reset":
            errorStreak = 0
        case "snapshot":
            broadcast("snapshot", [:])
        case "night", "day", "auto", "sandstorm", "nye", "uae-national", "ramadan", "eid-fitr":
            broadcast("previewTheme", ["id": name])
        default:
            NSLog("Khor: unknown event \(name)")
        }
    }

    // MARK: menu bar

    private func setupMenu() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        if let image = NSImage(systemSymbolName: "fish", accessibilityDescription: "Khor") {
            image.isTemplate = true
            statusItem.button?.image = image
        } else {
            statusItem.button?.title = "DD"
        }
        let menu = NSMenu()
        menu.delegate = self
        statusItem.menu = menu
    }

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()
        menu.addItem(item(paused ? "Resume scene" : "Pause scene", #selector(togglePause)))
        let mute = item("Mute sounds", #selector(toggleMute))
        mute.state = sounds.muted ? .on : .off
        menu.addItem(mute)
        menu.addItem(.separator())

        let test = NSMenu()
        test.addItem(item("Claude Code finished", #selector(testDone)))
        test.addItem(item("Claude Code waiting", #selector(testWaiting)))
        test.addItem(item("Error (adds to streak)", #selector(testError)))
        test.addItem(item("Reset error streak", #selector(resetStreak)))
        let testItem = NSMenuItem(title: "Test events", action: nil, keyEquivalent: "")
        testItem.submenu = test
        menu.addItem(testItem)

        let longMenu = NSMenu()
        for n in 2...6 {
            let i = item("After \(n) errors in a row", #selector(setLongMeme(_:)))
            i.tag = n
            i.state = n == longMemeAt ? .on : .off
            longMenu.addItem(i)
        }
        let longItem = NSMenuItem(title: "Long meme", action: nil, keyEquivalent: "")
        longItem.submenu = longMenu
        menu.addItem(longItem)

        let themes = NSMenu()
        let names: [(String, String)] = [
            ("auto", "Today (automatic)"), ("uae-national", "UAE National Day"), ("commemoration", "Commemoration Day"),
            ("nye", "New Year's Eve"), ("ramadan", "Ramadan"), ("eid-fitr", "Eid al-Fitr"), ("eid-adha", "Eid al-Adha"),
            ("egypt-oct6", "Egypt: October 6"), ("egypt-jul23", "Egypt: July 23"), ("sham-elnessim", "Sham El-Nessim"),
            ("sandstorm", "Summer sandstorm"), ("night", "Force night"), ("day", "Force day"),
        ]
        for (id, title) in names {
            let i = item(title, #selector(previewTheme(_:)))
            i.representedObject = id
            themes.addItem(i)
        }
        let themeItem = NSMenuItem(title: "Preview special day", action: nil, keyEquivalent: "")
        themeItem.submenu = themes
        menu.addItem(themeItem)
        menu.addItem(.separator())

        let login = item("Open at login", #selector(toggleLogin))
        login.state = SMAppService.mainApp.status == .enabled ? .on : .off
        menu.addItem(login)
        menu.addItem(item("Open sounds folder", #selector(openSounds)))
        menu.addItem(item("Reload scene", #selector(reloadScene)))
        menu.addItem(.separator())
        menu.addItem(item("Quit Khor", #selector(quit)))
    }

    private func item(_ title: String, _ action: Selector) -> NSMenuItem {
        let i = NSMenuItem(title: title, action: action, keyEquivalent: "")
        i.target = self
        return i
    }

    @objc private func togglePause() {
        paused.toggle()
        broadcast("pause", ["paused": paused])
        if paused { tap.stop() } else { tap.start() }
    }
    @objc private func toggleMute() { sounds.muted.toggle() }
    @objc private func testDone() { handleEvent("done") }
    @objc private func testWaiting() { handleEvent("waiting") }
    @objc private func testError() { handleEvent("error") }
    @objc private func resetStreak() { errorStreak = 0 }
    @objc private func setLongMeme(_ sender: NSMenuItem) { longMemeAt = sender.tag }
    @objc private func previewTheme(_ sender: NSMenuItem) {
        broadcast("previewTheme", ["id": sender.representedObject as? String ?? "auto"])
    }
    @objc private func toggleLogin() {
        do {
            if SMAppService.mainApp.status == .enabled { try SMAppService.mainApp.unregister() }
            else { try SMAppService.mainApp.register() }
        } catch {
            NSLog("Khor: login item change failed: \(error)")
        }
    }
    @objc private func openSounds() { NSWorkspace.shared.open(SoundBoard.folder) }
    @objc private func reloadScene() { windows.forEach { $0.reload() } }
    @objc private func quit() { NSApp.terminate(nil) }
}
