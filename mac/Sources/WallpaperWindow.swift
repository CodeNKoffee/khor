import AppKit
import WebKit

/// Serves the bundled web scene over a private `desk://` scheme so ES modules load cleanly.
final class SchemeHandler: NSObject, WKURLSchemeHandler {
    let root: URL
    init(root: URL) { self.root = root.standardizedFileURL }

    private static let mime: [String: String] = [
        "html": "text/html", "js": "text/javascript", "mjs": "text/javascript", "css": "text/css",
        "json": "application/json", "png": "image/png", "jpg": "image/jpeg", "svg": "image/svg+xml", "wav": "audio/wav", "mp4": "video/mp4",
    ]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/wallpaper.html" }
        let file = root.appendingPathComponent(String(path.dropFirst())).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let type = Self.mime[file.pathExtension.lowercased()] ?? "application/octet-stream"
        let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: [
            "Content-Type": type, "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store",
        ])!
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

/// One borderless, click-through window per screen, parked at desktop level (below the icons).
final class WallpaperWindow: NSWindow, WKNavigationDelegate, WKScriptMessageHandler {
    let web: WKWebView
    let targetScreen: NSScreen
    private var loaded = false
    private var pending: [String] = []

    init(screen: NSScreen, handler: SchemeHandler) {
        targetScreen = screen
        let cfg = WKWebViewConfiguration()
        cfg.setURLSchemeHandler(handler, forURLScheme: "desk")
        cfg.mediaTypesRequiringUserActionForPlayback = []
        let controller = WKUserContentController()
        // tell the page it lives in the app from the first moment, so it never shows the browser preview's help line
        controller.addUserScript(WKUserScript(source: "window.DD_NATIVE = true;", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        cfg.userContentController = controller
        web = WKWebView(frame: NSRect(origin: .zero, size: screen.frame.size), configuration: cfg)

        super.init(contentRect: screen.frame, styleMask: .borderless, backing: .buffered, defer: false)
        controller.add(self, name: "desk")
        setFrame(screen.frame, display: false)
        level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopWindow)))
        collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
        ignoresMouseEvents = true
        isOpaque = true
        hasShadow = false
        isReleasedWhenClosed = false
        backgroundColor = NSColor(red: 0.05, green: 0.09, blue: 0.14, alpha: 1)

        web.autoresizingMask = [.width, .height]
        web.navigationDelegate = self
        web.setValue(false, forKey: "drawsBackground")
        contentView = web
        web.load(URLRequest(url: URL(string: "desk://app/wallpaper.html")!))

        NotificationCenter.default.addObserver(
            self, selector: #selector(occlusionChanged),
            name: NSWindow.didChangeOcclusionStateNotification, object: self)
    }

    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loaded = true
        for js in pending { web.evaluateJavaScript(js, completionHandler: nil) }
        pending.removeAll()
    }

    /// Sends an event into the scene: `window.desk.receive(type, payload)`.
    func send(_ type: String, _ payload: [String: Any], queueIfLoading: Bool = true) {
        guard let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else { return }
        let js = "window.desk&&window.desk.receive(\"\(type)\",\(json))"
        if loaded {
            web.evaluateJavaScript(js, completionHandler: nil)
        } else if queueIfLoading, pending.count < 40 {
            pending.append(js)
        }
    }

    var onSound: ((String) -> Void)?

    /// Messages from the scene: sound requests (only names the app allows) and debug snapshots.
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        if type == "sound", let key = body["key"] as? String {
            onSound?(key)
            return
        }
        guard type == "snapshot",
              let dataURL = body["data"] as? String, let comma = dataURL.firstIndex(of: ","),
              let data = Data(base64Encoded: String(dataURL[dataURL.index(after: comma)...])) else { return }
        let index = NSScreen.screens.firstIndex(of: targetScreen) ?? 0
        let url = SoundBoard.folder.deletingLastPathComponent().appendingPathComponent("snapshot-\(index).jpg")
        try? data.write(to: url)
    }

    @objc private func occlusionChanged() {
        send("visible", ["visible": occlusionState.contains(.visible)])
    }

    func reload() {
        loaded = false
        web.reload()
    }
}
