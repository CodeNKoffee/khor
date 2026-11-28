import AppKit

/// Plays your meme clips from ~/Library/Application Support/Khor/sounds, falling back to built-in
/// macOS sounds as placeholders. Silent during calls (mic in use) and when muted from the menu.
final class SoundBoard {
    static let folder = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent("Library/Application Support/Khor/sounds", isDirectory: true)

    var quiet = false
    var muted: Bool {
        get { UserDefaults.standard.bool(forKey: "muted") }
        set { UserDefaults.standard.set(newValue, forKey: "muted") }
    }
    private var playing: [NSSound] = []

    init() {
        let fm = FileManager.default
        try? fm.createDirectory(at: Self.folder, withIntermediateDirectories: true)
        let readme = Self.folder.appendingPathComponent("README.txt")
        if !fm.fileExists(atPath: readme.path) {
            let text = """
            Drop your own meme clips here (mp3, m4a, wav, aiff or caf). File names:

              done        Claude Code finished
              waiting     Claude Code needs you
              error-1     first error in a row
              error-2     second error in a row
              error-3     third error in a row
              error-long  the long dramatic one (after N errors, set in the menu)

            Example: done.mp3, error-long.m4a. Missing files fall back to built-in Mac sounds.
            """
            try? text.write(to: readme, atomically: true, encoding: .utf8)
        }
    }

    func play(_ key: String, fallback: [String]) {
        guard !quiet, !muted else { return }
        if let url = clip(key), let sound = NSSound(contentsOf: url, byReference: true) {
            keep(sound); sound.play(); return
        }
        for (i, name) in fallback.enumerated() {
            DispatchQueue.main.asyncAfter(deadline: .now() + Double(i) * 0.42) { [weak self] in
                guard let sound = NSSound(named: NSSound.Name(name))?.copy() as? NSSound else { return }
                self?.keep(sound); sound.play()
            }
        }
    }

    private func keep(_ sound: NSSound) {
        playing.append(sound)
        if playing.count > 12 { playing.removeFirst(playing.count - 12) }
    }

    private func clip(_ key: String) -> URL? {
        for ext in ["mp3", "m4a", "wav", "aiff", "caf", "aac"] {
            let url = Self.folder.appendingPathComponent("\(key).\(ext)")
            if FileManager.default.fileExists(atPath: url.path) { return url }
        }
        return nil
    }
}
