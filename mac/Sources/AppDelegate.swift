import AppKit
import Carbon.HIToolbox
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
    private var moodOverride: String?
    private var lastSceneSound: [String: Date] = [:]

    private var longMemeAt: Int {
        get { let v = UserDefaults.standard.integer(forKey: "longMemeAt"); return v == 0 ? 4 : v }
        set { UserDefaults.standard.set(newValue, forKey: "longMemeAt") }
    }
    /// Clicking the desktop on recent macOS also hides your windows ("Click wallpaper to reveal desktop"),
    /// so feeding by click is opt-in. The hotkey is the everyday way to feed.
    private var feedOnClick: Bool {
        get { UserDefaults.standard.bool(forKey: "feedOnClick") }
        set { UserDefaults.standard.set(newValue, forKey: "feedOnClick") }
    }
    private var hotKey: EventHotKeyRef?
    /// Real Dubai weather from Open-Meteo. Khor's only automatic network traffic, repeated every 20 minutes; it can be switched off.
    /// The one other request is the version check, sent only when the user clicks "Check for updates…" (UpdateCheck.swift).
    private var liveWeather: Bool {
        get { UserDefaults.standard.object(forKey: "liveWeather") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "liveWeather") }
    }

    private var beatSync: Bool {
        get { UserDefaults.standard.object(forKey: "beatSync") as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: "beatSync") }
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
        registerFeedHotKey()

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
        updateTap()

        server.onEvent = { [weak self] name in self?.handleEvent(name) }
        server.start()
        welcomeOnce()
    }

    /// Opening Khor again while it runs (from Launchpad, Spotlight or Finder) shows its menu, so it never seems to do nothing.
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        statusItem.button?.performClick(nil)
        return false
    }

    /// The first launch plays the intro: a short tour of the scene that ends on where Khor lives
    /// (it has no Dock icon or window) and an "Open at login" choice.
    private func welcomeOnce() {
        guard !UserDefaults.standard.bool(forKey: "welcomed") else { return }
        UserDefaults.standard.set(true, forKey: "welcomed")
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) { [weak self] in self?.playIntro(firstRun: true) }
    }

    private var intro: IntroWindow?

    @objc private func playIntro() { playIntro(firstRun: false) }

    private func playIntro(firstRun: Bool) {
        if let open = intro { open.show(); return }
        let w = IntroWindow(handler: handler)
        w.onSound = { [weak self] key in
            guard ["done", "feed", "flamingos", "falcon", "whale-shark", "fireworks"].contains(key) else { return }
            self?.sounds.play(key, fallback: [])
        }
        w.onDone = { [weak self] login in
            guard let self else { return }
            self.intro = nil
            if login, SMAppService.mainApp.status != .enabled {
                do { try SMAppService.mainApp.register() } catch {
                    let failed = NSAlert()
                    failed.messageText = "Couldn't turn on Open at login"
                    failed.informativeText = "\(error.localizedDescription)\n\nChoose Open at login from the خور menu to try again, or add Khor in System Settings → General → Login Items."
                    failed.runModal()
                }
            }
            // point at the menu once, so the first run ends where everything lives
            if firstRun { DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { self.statusItem.button?.performClick(nil) } }
        }
        intro = w
        w.show()
    }

    func applicationWillTerminate(_ notification: Notification) {
        tap.stop()
    }

    // MARK: windows

    private func buildWindows() {
        windows.forEach { $0.orderOut(nil) }
        windows = NSScreen.screens.map { screen in
            let w = WallpaperWindow(screen: screen, handler: handler)
            w.onSound = { [weak self] key in self?.sceneSound(key) }
            return w
        }
        windows.forEach { $0.orderFront(nil) }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in
            self?.watch.resendAll()
            if let mood = self?.moodOverride { self?.broadcast("moodOverride", ["mood": mood]) }
            if let on = self?.liveWeather { self?.broadcast("weather", ["on": on]) }
        }
    }

    @objc private func screensChanged() {
        buildWindows()
    }

    private func broadcast(_ type: String, _ payload: [String: Any], queue: Bool = true) {
        windows.forEach { $0.send(type, payload, queueIfLoading: queue) }
    }

    /// The scene asks for a sound (for example the iftar cannon at sunset). Every screen asks, so play it once.
    private func sceneSound(_ key: String) {
        let allowed: [String: [String]] = ["iftar-cannon": ["Submarine", "Basso"]]
        guard let fallback = allowed[key] else { return }
        if let last = lastSceneSound[key], Date().timeIntervalSince(last) < 5 { return }
        lastSceneSound[key] = Date()
        sounds.play(key, fallback: fallback)
    }

    private func updateTap() {
        if beatSync && !paused { tap.start() } else { tap.stop() }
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

    /// With "Feed with desktop clicks" on, a click feeds the fish when it lands on the bare desktop.
    private func globalClick() {
        let p = NSEvent.mouseLocation
        guard feedOnClick, isDesktop(at: p) else { return }
        feed(at: p)
    }

    /// Throw food towards the cursor (the scene works out where that is on the water).
    private func feed(at p: NSPoint) {
        sounds.play("feed", fallback: ["Pop"])
        for w in windows where w.targetScreen.frame.contains(p) {
            let f = w.targetScreen.frame
            w.send("click", ["x": (p.x - f.minX) / f.width, "y": 1 - (p.y - f.minY) / f.height])
        }
    }

    /// Control-Option-F feeds the fish wherever the cursor is, from any app. A Carbon hotkey needs no
    /// Accessibility or Input Monitoring permission, and Khor sees no other keys.
    private func registerFeedHotKey() {
        var type = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed))
        let me = Unmanaged.passUnretained(self).toOpaque()
        InstallEventHandler(GetApplicationEventTarget(), { _, _, data in
            guard let data else { return noErr }
            let app = Unmanaged<AppDelegate>.fromOpaque(data).takeUnretainedValue()
            DispatchQueue.main.async { app.feed(at: NSEvent.mouseLocation) }
            return noErr
        }, 1, &type, me, nil)
        let id = EventHotKeyID(signature: OSType(0x4B484F52), id: 1) // 'KHOR'
        RegisterEventHotKey(UInt32(kVK_ANSI_F), UInt32(controlKey | optionKey), id, GetApplicationEventTarget(), 0, &hotKey)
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

    // MARK: events (Claude Code, zsh, git, scripts). 1.0 names still work.

    private func handleEvent(_ name: String) {
        switch name {
        case "done", "claude-done":
            errorStreak = 0
            sounds.play("done", fallback: ["Glass", "Hero"])
            broadcast("dev", ["kind": "done"])
        case "waiting", "claude-waiting":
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
        case "success":
            // Sent by the zsh hook after every successful command. Only a broken long streak is celebrated.
            if errorStreak >= longMemeAt {
                sounds.play("streak-broken", fallback: ["Hero"])
                broadcast("dev", ["kind": "streakBroken"])
            }
            errorStreak = 0
        case "reset":
            errorStreak = 0
        case "commit", "git-commit":
            sounds.play("git-commit", fallback: ["Pop"])
            broadcast("dev", ["kind": "commit"])
        case "iftar", "iftar-cannon":
            sounds.play("iftar-cannon", fallback: ["Submarine", "Basso"])
            broadcast("dev", ["kind": "iftar"])
        case "whale-shark", "falcon", "flamingos", "fireworks", "feed":
            sounds.play(name, fallback: [])
            broadcast("summon", ["what": name])
        case "snapshot":
            broadcast("snapshot", [:])
        case "snapshot-long":
            broadcast("snapshot", ["frames": 90])
        case "night", "day", "auto", "sandstorm", "nye", "uae-national", "ramadan", "eid-fitr", "eid-adha", "flag-day":
            broadcast("previewTheme", ["id": name])
        default:
            // Any other name plays a matching clip from the sounds folder, if there is one.
            sounds.play(name, fallback: [])
        }
    }

    // MARK: menu bar

    private func setupMenu() {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        if let image = NSImage(named: "MenuIcon") { // the خور wordmark, tinted by macOS for light and dark menu bars
            image.isTemplate = true
            image.size = NSSize(width: 23, height: 16)
            image.accessibilityDescription = "Khor"
            statusItem.button?.image = image
        } else if let image = NSImage(systemSymbolName: "fish", accessibilityDescription: "Khor") {
            image.isTemplate = true
            statusItem.button?.image = image
        } else {
            statusItem.button?.title = "Khor"
        }
        let menu = NSMenu()
        menu.delegate = self
        statusItem.menu = menu
    }

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()

        let moods = NSMenu()
        let auto = item("Automatic", #selector(setMood(_:)))
        auto.state = moodOverride == nil ? .on : .off
        moods.addItem(auto)
        moods.addItem(.separator())
        for (id, title) in [("default", "Default"), ("coding", "Coding"), ("chat", "Chat"), ("music", "Music"), ("call", "Call"), ("finder", "Finder")] {
            let i = item(title, #selector(setMood(_:)))
            i.representedObject = id
            i.state = moodOverride == id ? .on : .off
            moods.addItem(i)
        }
        menu.addItem(submenu("Mood", moods))

        let feedItem = item("Feed the fish", #selector(feedFromMenu))
        feedItem.keyEquivalent = "f"; feedItem.keyEquivalentModifierMask = [.control, .option]
        menu.addItem(feedItem)
        let summon = NSMenu()
        for (title, ev) in [("Whale shark", "whale-shark"), ("Falcon", "falcon"), ("Flamingos", "flamingos"), ("Fireworks", "fireworks")] {
            let i = item(title, #selector(sendEvent(_:)))
            i.representedObject = ev
            summon.addItem(i)
        }
        menu.addItem(submenu("Summon", summon))

        let test = NSMenu()
        for (title, ev) in [("Claude Code finished", "done"), ("Claude Code waiting", "waiting"), ("Error (adds to streak)", "error"),
                            ("Success (ends a streak)", "success"), ("Git commit", "commit"), ("Iftar cannon", "iftar")] {
            let i = item(title, #selector(sendEvent(_:)))
            i.representedObject = ev
            test.addItem(i)
        }
        menu.addItem(submenu("Test events", test))
        menu.addItem(.separator())

        menu.addItem(item(paused ? "Resume scene" : "Pause scene", #selector(togglePause)))
        let mute = item("Mute sounds", #selector(toggleMute))
        mute.state = sounds.muted ? .on : .off
        menu.addItem(mute)
        let beat = item("Beat sync with music", #selector(toggleBeat))
        beat.state = beatSync ? .on : .off
        menu.addItem(beat)
        let wx = item("Live Dubai weather", #selector(toggleWeather))
        wx.state = liveWeather ? .on : .off
        menu.addItem(wx)

        let longMenu = NSMenu()
        for n in 2...6 {
            let i = item("After \(n) errors in a row", #selector(setLongMeme(_:)))
            i.tag = n
            i.state = n == longMemeAt ? .on : .off
            longMenu.addItem(i)
        }
        menu.addItem(submenu("Long meme", longMenu))

        let themes = NSMenu()
        let names: [(String, String)] = [
            ("auto", "Today (automatic)"), ("uae-national", "UAE National Day"), ("commemoration", "Commemoration Day"),
            ("nye", "New Year's Eve"), ("ramadan", "Ramadan"), ("eid-fitr", "Eid al-Fitr"), ("eid-adha", "Eid al-Adha"),
            ("flag-day", "UAE Flag Day"), ("arafat", "Arafat Day"), ("hijri-new-year", "Islamic New Year"), ("mawlid", "Mawlid"),
            ("sandstorm", "Summer sandstorm"), ("night", "Force night"), ("day", "Force day"),
        ]
        for (id, title) in names {
            let i = item(title, #selector(previewTheme(_:)))
            i.representedObject = id
            themes.addItem(i)
        }
        menu.addItem(submenu("Preview special day", themes))
        menu.addItem(.separator())

        let login = item("Open at login", #selector(toggleLogin))
        login.state = SMAppService.mainApp.status == .enabled ? .on : .off
        menu.addItem(login)
        let clickFeed = item("Feed with desktop clicks", #selector(toggleClickFeed))
        clickFeed.state = feedOnClick ? .on : .off
        clickFeed.toolTip = "Off by default: on recent macOS, clicking the desktop also hides your windows."
        menu.addItem(clickFeed)
        menu.addItem(item("Play intro", #selector(playIntro as () -> Void)))
        menu.addItem(item("Open sounds folder", #selector(openSounds)))
        menu.addItem(item("Reload scene", #selector(reloadScene)))
        menu.addItem(item("Check for updates…", #selector(checkForUpdates)))
        menu.addItem(.separator())
        let quit = item("Quit Khor", #selector(quit))
        quit.keyEquivalent = "q"
        menu.addItem(quit)
    }

    private func item(_ title: String, _ action: Selector) -> NSMenuItem {
        let i = NSMenuItem(title: title, action: action, keyEquivalent: "")
        i.target = self
        return i
    }

    private func submenu(_ title: String, _ menu: NSMenu) -> NSMenuItem {
        let i = NSMenuItem(title: title, action: nil, keyEquivalent: "")
        i.submenu = menu
        return i
    }

    @objc private func setMood(_ sender: NSMenuItem) {
        moodOverride = sender.representedObject as? String
        broadcast("moodOverride", ["mood": moodOverride ?? "auto"])
    }
    @objc private func feedFromMenu() { handleEvent("feed") }
    @objc private func toggleClickFeed() { feedOnClick.toggle() }
    @objc private func sendEvent(_ sender: NSMenuItem) {
        if let ev = sender.representedObject as? String { handleEvent(ev) }
    }
    @objc private func togglePause() {
        paused.toggle()
        broadcast("pause", ["paused": paused])
        updateTap()
    }
    @objc private func toggleMute() { sounds.muted.toggle() }
    @objc private func toggleWeather() {
        liveWeather.toggle()
        broadcast("weather", ["on": liveWeather])
    }
    @objc private func toggleBeat() {
        beatSync.toggle()
        updateTap()
    }
    @objc private func setLongMeme(_ sender: NSMenuItem) { longMemeAt = sender.tag }
    @objc private func previewTheme(_ sender: NSMenuItem) {
        broadcast("previewTheme", ["id": sender.representedObject as? String ?? "auto"])
    }
    @objc private func toggleLogin() {
        do {
            if SMAppService.mainApp.status == .enabled { try SMAppService.mainApp.unregister() }
            else { try SMAppService.mainApp.register() }
        } catch {
            let alert = NSAlert()
            alert.messageText = "Couldn't change Open at login"
            alert.informativeText = "\(error.localizedDescription)\n\nYou can add Khor in System Settings → General → Login Items instead."
            alert.runModal()
        }
    }
    @objc private func openSounds() { NSWorkspace.shared.open(SoundBoard.folder) }
    @objc private func reloadScene() {
        windows.forEach { $0.reload() }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in
            if let on = self?.liveWeather { self?.broadcast("weather", ["on": on]) }
        }
    }
    @objc private func checkForUpdates() { UpdateCheck.run() }
    @objc private func quit() { NSApp.terminate(nil) }
}
