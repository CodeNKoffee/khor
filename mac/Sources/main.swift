import AppKit

// Khor: an interactive live wallpaper that sits behind the desktop icons.
// Menu-bar only app (no Dock icon). Built locally, no paid Apple Developer account needed.
let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
