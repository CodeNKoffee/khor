import AppKit
import ServiceManagement

final class AppDelegate: NSObject, NSApplicationDelegate {
    private var statusItem: NSStatusItem!
    private var windows: [WallpaperWindow] = []
    private var config = AppConfig.load()
    private let input = InputMonitor()
    private lazy var moods = MoodMonitor(config: config)
    private let audio = AudioTap()
    private let events = EventServer()
    private var soundWatcher: DirectoryWatcher?
    private var configWatcher: DirectoryWatcher?

    private var muted = UserDefaults.standard.bool(forKey: "muted")
    private var beatSync = UserDefaults.standard.object(forKey: "beatSync") as? Bool ?? true
    private var paused = false

    func applicationDidFinishLaunching(_ note: Notification) {
        Paths.ensure()
        buildWindows()
        buildMenu()

        input.onMove = { [weak self] p in self?.forwardPointer(p, type: "mouse") }
        input.onDesktopClick = { [weak self] p in self?.forwardPointer(p, type: "click") }
        input.onIdle = { [weak self] s in self?.broadcast(["type": "idle", "seconds": s]) }
        input.start()

        moods.onChange = { [weak self] mood in self?.moodChanged(mood) }
        moods.start()

        audio.onLevels = { [weak self] msg in self?.broadcast(msg) }

        events.onEvent = { [weak self] name in self?.broadcast(["type": "event", "name": name]) }
        events.start(port: config.eventPort)

        soundWatcher = DirectoryWatcher(url: Paths.sounds) { [weak self] in self?.broadcast(["type": "sounds-changed"]) }
        configWatcher = DirectoryWatcher(url: Paths.home) { [weak self] in self?.configChanged() }

        let nc = NotificationCenter.default
        nc.addObserver(forName: NSApplication.didChangeScreenParametersNotification, object: nil, queue: .main) { [weak self] _ in self?.buildWindows() }
        nc.addObserver(forName: .tideWindowReady, object: nil, queue: .main) { [weak self] n in
            guard let self, let w = n.object as? WallpaperWindow else { return }
            w.send(["type": "mood", "mood": self.moods.mood])
            w.send(["type": "mute", "muted": self.muted])
            self.sendPowerHint(to: w)
        }
        nc.addObserver(forName: Notification.Name.NSProcessInfoPowerStateDidChange, object: nil, queue: .main) { [weak self] _ in
            self?.windows.forEach { self?.sendPowerHint(to: $0) }
        }
        nc.addObserver(forName: NSWindow.didChangeOcclusionStateNotification, object: nil, queue: .main) { [weak self] n in
            guard let self, let w = n.object as? WallpaperWindow else { return }
            w.send(["type": "visibility", "visible": !self.paused && w.occlusionState.contains(.visible)])
        }
    }

    // MARK: Windows

    private func buildWindows() {
        windows.forEach { $0.orderOut(nil); $0.close() }
        let screens = config.screens == "all" ? NSScreen.screens : [NSScreen.main ?? NSScreen.screens[0]]
        windows = screens.map { WallpaperWindow(screen: $0) }
        windows.forEach { $0.orderFront(nil) }
    }

    private func broadcast(_ msg: [String: Any]) { windows.forEach { $0.send(msg) } }

    /// Sends the cursor to the window whose screen it is on, as 0..1 coordinates (top-left origin).
    private func forwardPointer(_ p: NSPoint, type: String) {
        for w in windows {
            let f = w.targetScreen.frame
            guard f.contains(p) else { continue }
            w.send(["type": type, "x": (p.x - f.minX) / f.width, "y": 1 - (p.y - f.minY) / f.height])
        }
    }

    private func sendPowerHint(to w: WallpaperWindow) {
        let low = ProcessInfo.processInfo.isLowPowerModeEnabled
        w.send(["type": "config", "config": ["fps": low ? 20 : 30, "maxPixelRatio": low ? 1.0 : 1.5]])
    }

    private func moodChanged(_ mood: String) {
        broadcast(["type": "mood", "mood": mood])
        if mood == "music" && beatSync && !paused { audio.start() } else { audio.stop() }
        rebuildMoodMenu()
    }

    private func configChanged() {
        config = AppConfig.load()
        buildWindows()
    }

    // MARK: Menu

    private let moodMenu = NSMenu()

    private func buildMenu() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        if let b = statusItem.button {
            b.image = NSImage(systemSymbolName: "fish", accessibilityDescription: "Khor")
                ?? NSImage(systemSymbolName: "drop", accessibilityDescription: "Khor")
        }
        let menu = NSMenu()
        menu.addItem(withTitle: "Khor", action: nil, keyEquivalent: "").isEnabled = false
        menu.addItem(.separator())

        let moodItem = NSMenuItem(title: "Mood", action: nil, keyEquivalent: "")
        moodItem.submenu = moodMenu
        menu.addItem(moodItem)
        rebuildMoodMenu()

        menu.addItem(item("Feed the fish", #selector(feed)))
        let summon = NSMenuItem(title: "Summon", action: nil, keyEquivalent: "")
        let sm = NSMenu()
        [("Whale shark", "whale-shark"), ("Falcon", "falcon"), ("Flamingos", "flamingos"), ("Fireworks", "fireworks")].forEach { title, ev in
            let i = item(title, #selector(sendEvent(_:))); i.representedObject = ev; sm.addItem(i)
        }
        summon.submenu = sm
        menu.addItem(summon)

        let test = NSMenuItem(title: "Test dev events", action: nil, keyEquivalent: "")
        let tm = NSMenu()
        [("Claude Code done", "claude-done"), ("Claude Code waiting", "claude-waiting"), ("Error", "error"),
         ("Success (ends a streak)", "success"), ("Git commit", "git-commit")].forEach { title, ev in
            let i = item(title, #selector(sendEvent(_:))); i.representedObject = ev; tm.addItem(i)
        }
        test.submenu = tm
        menu.addItem(test)
        menu.addItem(.separator())

        let mute = item("Mute sounds", #selector(toggleMute(_:))); mute.state = muted ? .on : .off; menu.addItem(mute)
        let beat = item("Beat sync with music", #selector(toggleBeat(_:))); beat.state = beatSync ? .on : .off; menu.addItem(beat)
        let pause = item("Pause wallpaper", #selector(togglePause(_:))); menu.addItem(pause)
        let login = item("Open at login", #selector(toggleLogin(_:)))
        login.state = SMAppService.mainApp.status == .enabled ? .on : .off
        menu.addItem(login)
        menu.addItem(.separator())
        menu.addItem(item("Open sounds folder", #selector(openSounds)))
        menu.addItem(item("Edit settings", #selector(openConfig)))
        menu.addItem(item("Reload wallpaper", #selector(reloadAll)))
        menu.addItem(.separator())
        menu.addItem(item("Quit Khor", #selector(quit), key: "q"))
        statusItem.menu = menu
    }

    private func item(_ title: String, _ sel: Selector, key: String = "") -> NSMenuItem {
        let i = NSMenuItem(title: title, action: sel, keyEquivalent: key); i.target = self; return i
    }

    private func rebuildMoodMenu() {
        moodMenu.removeAllItems()
        let current = moods.override
        let auto = item("Automatic (\(moods.mood))", #selector(setMood(_:))); auto.state = current == nil ? .on : .off
        moodMenu.addItem(auto)
        moodMenu.addItem(.separator())
        for m in ["default", "coding", "chat", "music", "call", "finder"] {
            let i = item(m.capitalized, #selector(setMood(_:))); i.representedObject = m
            i.state = current == m ? .on : .off
            moodMenu.addItem(i)
        }
    }

    @objc private func setMood(_ sender: NSMenuItem) { moods.override = sender.representedObject as? String; rebuildMoodMenu() }
    @objc private func feed() { broadcast(["type": "event", "name": "feed"]) }
    @objc private func sendEvent(_ sender: NSMenuItem) {
        if let ev = sender.representedObject as? String { broadcast(["type": "event", "name": ev]) }
    }
    @objc private func toggleMute(_ sender: NSMenuItem) {
        muted.toggle(); sender.state = muted ? .on : .off
        UserDefaults.standard.set(muted, forKey: "muted")
        broadcast(["type": "mute", "muted": muted])
    }
    @objc private func toggleBeat(_ sender: NSMenuItem) {
        beatSync.toggle(); sender.state = beatSync ? .on : .off
        UserDefaults.standard.set(beatSync, forKey: "beatSync")
        moodChanged(moods.mood)
    }
    @objc private func togglePause(_ sender: NSMenuItem) {
        paused.toggle(); sender.state = paused ? .on : .off
        broadcast(["type": "visibility", "visible": !paused])
        moodChanged(moods.mood)
    }
    @objc private func toggleLogin(_ sender: NSMenuItem) {
        do {
            if SMAppService.mainApp.status == .enabled { try SMAppService.mainApp.unregister() }
            else { try SMAppService.mainApp.register() }
        } catch {
            let a = NSAlert()
            a.messageText = "Could not change Open at login"
            a.informativeText = "\(error.localizedDescription)\n\nYou can add Khor in System Settings → General → Login Items instead."
            a.runModal()
        }
        sender.state = SMAppService.mainApp.status == .enabled ? .on : .off
    }
    @objc private func openSounds() { NSWorkspace.shared.open(Paths.sounds) }
    @objc private func openConfig() {
        if !FileManager.default.fileExists(atPath: Paths.config.path) {
            try? "{\n}\n".write(to: Paths.config, atomically: true, encoding: .utf8)
        }
        NSWorkspace.shared.open(Paths.config)
    }
    @objc private func reloadAll() { config = AppConfig.load(); buildWindows() }
    @objc private func quit() { NSApp.terminate(nil) }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
