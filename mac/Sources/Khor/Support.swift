import Foundation

/// Everything the user can touch lives in ~/.khor:
///   config.json   settings (optional)
///   sounds/       custom clips named after events, e.g. claude-done.mp3
///   bin/          the khor-event helper used by shell and Claude Code hooks
enum Paths {
    static let home = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".khor", isDirectory: true)
    static let config = home.appendingPathComponent("config.json")
    static let sounds = home.appendingPathComponent("sounds", isDirectory: true)

    static var webRoot: URL {
        Bundle.main.resourceURL!.appendingPathComponent("web", isDirectory: true)
    }

    static func ensure() {
        try? FileManager.default.createDirectory(at: sounds, withIntermediateDirectories: true)
    }
}

/// The parts of config.json the Mac side reads. The web side reads the rest.
struct AppConfig {
    var screens = "main"              // "main" or "all"
    var eventPort: UInt16 = 47017
    var moods: [String: String] = [:]  // bundle id -> mood, merged over the defaults
    var micMeansCall = true

    static func load() -> AppConfig {
        var c = AppConfig()
        guard let data = try? Data(contentsOf: Paths.config),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return c }
        if let s = obj["screens"] as? String { c.screens = s }
        if let p = obj["eventPort"] as? Int, p > 0, p < 65536 { c.eventPort = UInt16(p) }
        if let m = obj["moods"] as? [String: String] { c.moods = m }
        if let mic = obj["micMeansCall"] as? Bool { c.micMeansCall = mic }
        return c
    }
}

/// Watches a directory and calls back (debounced) when anything in it changes.
final class DirectoryWatcher {
    private var source: DispatchSourceFileSystemObject?
    private var pending: DispatchWorkItem?

    init?(url: URL, onChange: @escaping () -> Void) {
        let fd = open(url.path, O_EVTONLY)
        guard fd >= 0 else { return nil }
        let src = DispatchSource.makeFileSystemObjectSource(fileDescriptor: fd, eventMask: [.write, .rename, .delete], queue: .main)
        src.setEventHandler { [weak self] in
            self?.pending?.cancel()
            let item = DispatchWorkItem(block: onChange)
            self?.pending = item
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5, execute: item)
        }
        src.setCancelHandler { close(fd) }
        src.resume()
        source = src
    }

    deinit { source?.cancel() }
}
