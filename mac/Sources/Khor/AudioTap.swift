import Foundation
import ScreenCaptureKit
import CoreMedia

/// Listens to system audio with ScreenCaptureKit and turns it into simple
/// levels (bass, mid, treble) plus a beat flag for the fountain.
/// It only runs while the music mood is active, and macOS asks once for
/// "Screen & System Audio Recording" permission. No audio is stored.
final class AudioTap: NSObject, SCStreamOutput, SCStreamDelegate {
    var onLevels: (([String: Any]) -> Void)?
    private var stream: SCStream?
    private let queue = DispatchQueue(label: "khor.audio")
    private(set) var running = false

    // Filter and detector state (touched only on `queue`).
    private var lowBass: Float = 0, lowMid: Float = 0
    private var peakBass: Float = 1e-4, peakMid: Float = 1e-4, peakTreble: Float = 1e-4, peakRms: Float = 1e-4
    private var avgBass: Float = 0
    private var lastBeat: Double = 0
    private var lastSend: Double = 0

    func start() {
        guard !running else { return }
        running = true
        Task {
            do {
                let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: true)
                guard let display = content.displays.first else { running = false; return }
                let filter = SCContentFilter(display: display, excludingApplications: [], exceptingWindows: [])
                let cfg = SCStreamConfiguration()
                cfg.capturesAudio = true
                cfg.excludesCurrentProcessAudio = true
                cfg.sampleRate = 48000
                cfg.channelCount = 2
                // Video is required by the API; keep it tiny and slow.
                cfg.width = 2; cfg.height = 2
                cfg.minimumFrameInterval = CMTime(value: 1, timescale: 1)
                let s = SCStream(filter: filter, configuration: cfg, delegate: self)
                try s.addStreamOutput(self, type: .audio, sampleHandlerQueue: queue)
                try s.addStreamOutput(self, type: .screen, sampleHandlerQueue: queue)
                try await s.startCapture()
                stream = s
            } catch {
                NSLog("Khor: audio capture unavailable: \(error.localizedDescription)")
                running = false
            }
        }
    }

    func stop() {
        guard running else { return }
        running = false
        let s = stream; stream = nil
        Task { try? await s?.stopCapture() }
    }

    func stream(_ stream: SCStream, didStopWithError error: Error) {
        running = false
        self.stream = nil
    }

    func stream(_ stream: SCStream, didOutputSampleBuffer sb: CMSampleBuffer, of type: SCStreamOutputType) {
        guard type == .audio, sb.isValid else { return }
        var needed = 0
        CMSampleBufferGetAudioBufferListWithRetainedBlockBuffer(sb, bufferListSizeNeededOut: &needed, bufferListOut: nil,
            bufferListSize: 0, blockBufferAllocator: nil, blockBufferMemoryAllocator: nil, flags: 0, blockBufferOut: nil)
        guard needed > 0 else { return }
        let raw = UnsafeMutableRawPointer.allocate(byteCount: needed, alignment: MemoryLayout<AudioBufferList>.alignment)
        defer { raw.deallocate() }
        let abl = raw.bindMemory(to: AudioBufferList.self, capacity: 1)
        var block: CMBlockBuffer?
        let status = CMSampleBufferGetAudioBufferListWithRetainedBlockBuffer(sb, bufferListSizeNeededOut: nil, bufferListOut: abl,
            bufferListSize: needed, blockBufferAllocator: kCFAllocatorDefault, blockBufferMemoryAllocator: kCFAllocatorDefault,
            flags: UInt32(kCMSampleBufferFlag_AudioBufferList_Assure16ByteAlignment), blockBufferOut: &block)
        guard status == noErr else { return }
        let buffers = UnsafeMutableAudioBufferListPointer(abl)
        guard let first = buffers.first, let data = first.mData else { return }
        let n = Int(first.mDataByteSize) / MemoryLayout<Float>.size
        guard n > 0 else { return }
        let samples = data.bindMemory(to: Float.self, capacity: n)

        // One-pole low-pass filters split the signal into rough bands.
        let fs: Float = 48000
        let aBass = 1 - expf(-2 * .pi * 150 / fs)
        let aMid = 1 - expf(-2 * .pi * 2000 / fs)
        var eBass: Float = 0, eMid: Float = 0, eTreble: Float = 0, eAll: Float = 0
        for i in 0..<n {
            let x = samples[i]
            lowBass += aBass * (x - lowBass)
            lowMid += aMid * (x - lowMid)
            let mid = lowMid - lowBass, treble = x - lowMid
            eBass += lowBass * lowBass; eMid += mid * mid; eTreble += treble * treble; eAll += x * x
        }
        let inv = 1 / Float(n)
        let bass = sqrtf(eBass * inv), mid = sqrtf(eMid * inv), treble = sqrtf(eTreble * inv), rms = sqrtf(eAll * inv)

        // Automatic gain: normalise against slowly decaying peaks.
        peakBass = max(peakBass * 0.998, bass); peakMid = max(peakMid * 0.998, mid)
        peakTreble = max(peakTreble * 0.998, treble); peakRms = max(peakRms * 0.998, rms)
        let nb = bass / peakBass, nm = mid / peakMid, nt = treble / peakTreble, nr = rms / peakRms

        // Beat: bass jumps well above its running average, at most ~4 per second.
        let now = CFAbsoluteTimeGetCurrent()
        avgBass = avgBass * 0.95 + nb * 0.05
        var beat = false
        if nb > avgBass * 1.45, nb > 0.35, now - lastBeat > 0.25, rms > 0.002 { beat = true; lastBeat = now }

        if beat || now - lastSend > 1.0 / 30.0 {
            lastSend = now
            let silent = rms < 0.0005
            let msg: [String: Any] = ["type": "audio", "rms": silent ? 0 : nr, "bass": silent ? 0 : nb,
                                      "mid": silent ? 0 : nm, "treble": silent ? 0 : nt, "beat": beat]
            DispatchQueue.main.async { [weak self] in self?.onLevels?(msg) }
        }
    }
}
