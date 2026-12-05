import AppKit

/// "Check for updates…" in the menu. Runs only when the user clicks it: one request to GitHub's
/// public releases API for the newest published release, nothing else, no background checks.
/// It never downloads or installs anything; if a newer version exists it opens the release page.
enum UpdateCheck {
    static let endpoint = URL(string: "https://api.github.com/repos/CodeNKoffee/khor/releases/latest")!
    private static var running = false

    /// True when `remote` (like "v2.10.0" or "2.9.2") is a higher version than `local` ("2.9.1").
    static func isNewer(_ remote: String, than local: String) -> Bool {
        func parts(_ s: String) -> [Int] {
            s.trimmingCharacters(in: CharacterSet(charactersIn: "vV "))
                .split(separator: ".").map { Int($0.prefix { $0.isNumber }) ?? 0 }
        }
        let a = parts(remote), b = parts(local)
        for i in 0..<max(a.count, b.count) {
            let x = i < a.count ? a[i] : 0, y = i < b.count ? b[i] : 0
            if x != y { return x > y }
        }
        return false
    }

    static var current: String {
        Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "0"
    }

    static func run() {
        guard !running else { return }
        running = true
        var req = URLRequest(url: endpoint, timeoutInterval: 10)
        req.setValue("application/vnd.github+json", forHTTPHeaderField: "Accept")
        URLSession.shared.dataTask(with: req) { data, response, error in
            var tag: String?, page: URL?
            if let data, (response as? HTTPURLResponse)?.statusCode == 200,
               let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
                tag = json["tag_name"] as? String
                // only ever open a page on github.com/CodeNKoffee/khor
                if let s = json["html_url"] as? String, let u = URL(string: s),
                   u.host == "github.com", u.path.hasPrefix("/CodeNKoffee/khor/") { page = u }
            }
            DispatchQueue.main.async {
                running = false
                show(tag: tag, page: page, failed: tag == nil)
            }
        }.resume()
    }

    private static func show(tag: String?, page: URL?, failed: Bool) {
        let alert = NSAlert()
        NSApp.activate(ignoringOtherApps: true)
        if failed || tag == nil {
            alert.messageText = "Couldn't check for updates"
            alert.informativeText = "Khor couldn't reach GitHub. Try again later, or look at github.com/CodeNKoffee/khor/releases."
            alert.runModal()
        } else if isNewer(tag!, than: current) {
            let v = tag!.trimmingCharacters(in: CharacterSet(charactersIn: "vV"))
            alert.messageText = "Khor \(v) is available"
            alert.informativeText = "You have \(current). Khor won't download or install anything itself: open the release page, download Khor.zip and replace the app."
            alert.addButton(withTitle: "Open release page")
            alert.addButton(withTitle: "Not now")
            if alert.runModal() == .alertFirstButtonReturn, let page { NSWorkspace.shared.open(page) }
        } else {
            alert.messageText = "Khor is up to date"
            alert.informativeText = "You have \(current), the newest release."
            alert.runModal()
        }
    }
}
