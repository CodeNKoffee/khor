import AppKit
import WebKit

/// Serves khor://app/... from the app bundle. config.json and sounds/ are
/// served from ~/.khor first, so custom clips override the placeholders.
final class TideSchemeHandler: NSObject, WKURLSchemeHandler {
    private static let mime: [String: String] = [
        "html": "text/html", "js": "text/javascript", "json": "application/json",
        "css": "text/css", "png": "image/png", "jpg": "image/jpeg",
        "mp3": "audio/mpeg", "m4a": "audio/mp4", "wav": "audio/wav", "aiff": "audio/aiff",
    ]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        var path = url.path
        while path.hasPrefix("/") { path.removeFirst() }
        if path.isEmpty { path = "index.html" }

        var file: URL?
        if !path.contains("..") {
            if path == "config.json" {
                file = Paths.config
            } else if path.hasPrefix("sounds/") {
                let name = String(path.dropFirst("sounds/".count))
                let user = Paths.sounds.appendingPathComponent(name)
                file = FileManager.default.fileExists(atPath: user.path) ? user : Paths.webRoot.appendingPathComponent(path)
            } else {
                file = Paths.webRoot.appendingPathComponent(path)
            }
        }

        let headers = ["Cache-Control": "no-store", "Access-Control-Allow-Origin": "*"]
        if let file, let data = try? Data(contentsOf: file) {
            var h = headers
            h["Content-Type"] = Self.mime[file.pathExtension.lowercased()] ?? "application/octet-stream"
            h["Content-Length"] = "\(data.count)"
            task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: h)!)
            task.didReceive(data)
        } else {
            task.didReceive(HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: headers)!)
            task.didReceive(Data())
        }
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

/// A borderless window that sits at desktop level, under the desktop icons,
/// on every Space. It never takes mouse events: the app forwards them.
final class WallpaperWindow: NSWindow, WKScriptMessageHandler {
    let webView: WKWebView
    let targetScreen: NSScreen
    private(set) var ready = false
    private var queued: [String] = []

    init(screen: NSScreen) {
        targetScreen = screen
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(TideSchemeHandler(), forURLScheme: "khor")
        config.mediaTypesRequiringUserActionForPlayback = []
        config.suppressesIncrementalRendering = true
        webView = WKWebView(frame: NSRect(origin: .zero, size: screen.frame.size), configuration: config)
        webView.setValue(false, forKey: "drawsBackground")

        super.init(contentRect: screen.frame, styleMask: [.borderless], backing: .buffered, defer: false)
        config.userContentController.add(WeakMessageHandler(self), name: "tide")

        level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopWindow)))
        collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle]
        ignoresMouseEvents = true
        isOpaque = true
        hasShadow = false
        backgroundColor = NSColor(red: 0.01, green: 0.07, blue: 0.11, alpha: 1)
        isReleasedWhenClosed = false
        contentView = webView
        setFrame(screen.frame, display: true)

        webView.load(URLRequest(url: URL(string: "khor://app/index.html")!))
    }

    func reload() {
        ready = false
        webView.reload()
    }

    /// Sends a message to the page as window.tide.receive(msg).
    func send(_ msg: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: msg),
              let json = String(data: data, encoding: .utf8) else { return }
        let js = "window.tide && window.tide.receive(\(json))"
        if ready { webView.evaluateJavaScript(js, completionHandler: nil) } else { queued.append(js) }
    }

    func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
        if type == "ready" {
            ready = true
            let pending = queued; queued.removeAll()
            pending.forEach { webView.evaluateJavaScript($0, completionHandler: nil) }
            NotificationCenter.default.post(name: .tideWindowReady, object: self)
        }
    }
}

extension Notification.Name {
    static let tideWindowReady = Notification.Name("tideWindowReady")
}

/// Avoids a retain cycle between the content controller and the window.
private final class WeakMessageHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ ucc: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(ucc, didReceive: message)
    }
}
