import AppKit
import WebKit

/// The first-launch intro (and "Play intro" in the menu): a normal window playing web/intro.html,
/// a short tour of the scene with a Skip button, ending on a welcome card.
final class IntroWindow: NSWindow, NSWindowDelegate, WKScriptMessageHandler {
    private let web: WKWebView
    var onSound: ((String) -> Void)?
    /// Called once, when the intro ends: true if the person ticked "Open Khor when I log in".
    var onDone: ((Bool) -> Void)?
    private var ended = false

    init(handler: SchemeHandler) {
        let cfg = WKWebViewConfiguration()
        cfg.setURLSchemeHandler(handler, forURLScheme: "desk")
        cfg.mediaTypesRequiringUserActionForPlayback = []
        let controller = WKUserContentController()
        cfg.userContentController = controller

        let visible = (NSScreen.main ?? NSScreen.screens[0]).visibleFrame
        let width = min(1280, visible.width * 0.78), height = min(width / 1.6, visible.height * 0.86)
        let rect = NSRect(x: visible.midX - width / 2, y: visible.midY - height / 2, width: width, height: height)
        web = WKWebView(frame: NSRect(origin: .zero, size: rect.size), configuration: cfg)

        super.init(contentRect: rect, styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
                   backing: .buffered, defer: false)
        controller.add(self, name: "intro")
        title = "Welcome to Khor"
        titleVisibility = .hidden
        titlebarAppearsTransparent = true
        isMovableByWindowBackground = true
        isReleasedWhenClosed = false
        minSize = NSSize(width: 720, height: 450)
        backgroundColor = NSColor(red: 0.02, green: 0.05, blue: 0.08, alpha: 1)
        delegate = self

        web.autoresizingMask = [.width, .height]
        web.setValue(false, forKey: "drawsBackground")
        contentView = web
        web.load(URLRequest(url: URL(string: "desk://app/intro.html")!))
    }

    func show() {
        NSApp.activate(ignoringOtherApps: true)
        makeKeyAndOrderFront(nil)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        if type == "sound", let key = body["key"] as? String {
            onSound?(key)
        } else if type == "done" {
            finish(login: body["login"] as? Bool ?? false)
            // fade out, then close
            NSAnimationContext.runAnimationGroup({ ctx in
                ctx.duration = 0.45
                animator().alphaValue = 0
            }, completionHandler: { [weak self] in self?.close() })
        }
    }

    func windowWillClose(_ notification: Notification) {
        finish(login: false)
        // the content controller holds this window strongly; let go so the window and its web view are freed
        web.configuration.userContentController.removeScriptMessageHandler(forName: "intro")
        web.stopLoading()
    }

    private func finish(login: Bool) {
        guard !ended else { return }
        ended = true
        onDone?(login)
    }
}
