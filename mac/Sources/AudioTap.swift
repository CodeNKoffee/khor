import AudioToolbox
import CoreAudio
import Foundation

/// Listens to everything the Mac is playing (Spotify, YouTube Music in a browser, anything) through a
/// Core Audio process tap (macOS 14.2+) and reports loudness and bass ~30 times a second.
/// Audio is only measured, never recorded or stored. macOS asks for "System Audio Recording" once.
final class AudioTap {
    var onLevels: ((Float, Float) -> Void)?

    private var tapID = AudioObjectID(kAudioObjectUnknown)
    private var aggregateID = AudioObjectID(kAudioObjectUnknown)
    private var procID: AudioDeviceIOProcID?
    private let ioQueue = DispatchQueue(label: "khor.audiotap", qos: .userInteractive)
    private var sampleRate: Float = 48_000
    private var lowpass: Float = 0
    private var sumBass: Float = 0, sumAll: Float = 0, count = 0
    private var wasSilent = false
    private var listening = false

    func start() {
        stop()
        let description = CATapDescription(stereoGlobalTapButExcludeProcesses: [])
        description.uuid = UUID()
        description.isPrivate = true
        description.muteBehavior = .unmuted

        var tap = AudioObjectID(kAudioObjectUnknown)
        var err = AudioHardwareCreateProcessTap(description, &tap)
        guard err == noErr else { NSLog("Khor: process tap unavailable (\(err))"); return }
        tapID = tap

        guard let outputUID = Self.defaultOutputUID() else { NSLog("Khor: no output device"); return }
        let aggregate: [String: Any] = [
            kAudioAggregateDeviceNameKey: "Khor Beat Tap",
            kAudioAggregateDeviceUIDKey: UUID().uuidString,
            kAudioAggregateDeviceMainSubDeviceKey: outputUID,
            kAudioAggregateDeviceIsPrivateKey: true,
            kAudioAggregateDeviceIsStackedKey: false,
            kAudioAggregateDeviceTapAutoStartKey: true,
            kAudioAggregateDeviceSubDeviceListKey: [[kAudioSubDeviceUIDKey: outputUID]],
            kAudioAggregateDeviceTapListKey: [[
                kAudioSubTapDriftCompensationKey: true,
                kAudioSubTapUIDKey: description.uuid.uuidString,
            ]],
        ]
        var device = AudioObjectID(kAudioObjectUnknown)
        err = AudioHardwareCreateAggregateDevice(aggregate as CFDictionary, &device)
        guard err == noErr else { NSLog("Khor: aggregate device failed (\(err))"); stop(); return }
        aggregateID = device
        sampleRate = Self.nominalRate(device) ?? 48_000

        err = AudioDeviceCreateIOProcIDWithBlock(&procID, aggregateID, ioQueue) { [weak self] _, input, _, _, _ in
            self?.process(input)
        }
        guard err == noErr else { NSLog("Khor: IO proc failed (\(err))"); stop(); return }
        err = AudioDeviceStart(aggregateID, procID)
        if err != noErr { NSLog("Khor: tap start failed (\(err))") }
        listenForOutputChanges()
    }

    func stop() {
        if aggregateID != kAudioObjectUnknown {
            AudioDeviceStop(aggregateID, procID)
            if let procID { AudioDeviceDestroyIOProcID(aggregateID, procID) }
            AudioHardwareDestroyAggregateDevice(aggregateID)
        }
        if tapID != kAudioObjectUnknown { AudioHardwareDestroyProcessTap(tapID) }
        aggregateID = AudioObjectID(kAudioObjectUnknown)
        tapID = AudioObjectID(kAudioObjectUnknown)
        procID = nil
    }

    private func process(_ input: UnsafePointer<AudioBufferList>) {
        let buffers = UnsafeMutableAudioBufferListPointer(UnsafeMutablePointer(mutating: input))
        let alpha = 1 - exp(-2 * Float.pi * 140 / sampleRate)
        for buffer in buffers {
            guard let samples = buffer.mData?.assumingMemoryBound(to: Float.self) else { continue }
            let channels = max(Int(buffer.mNumberChannels), 1)
            let frames = Int(buffer.mDataByteSize) / (MemoryLayout<Float>.size * channels)
            for f in 0..<frames {
                var s: Float = 0
                for c in 0..<channels { s += samples[f * channels + c] }
                s /= Float(channels)
                lowpass += alpha * (s - lowpass)
                sumBass += lowpass * lowpass
                sumAll += s * s
                count += 1
            }
        }
        guard count >= Int(sampleRate / 30) else { return }
        let bass = sqrt(sumBass / Float(count)), all = sqrt(sumAll / Float(count))
        sumBass = 0; sumAll = 0; count = 0
        let silent = all < 0.0003
        if silent && wasSilent { return }
        wasSilent = silent
        DispatchQueue.main.async { [weak self] in self?.onLevels?(bass, all) }
    }

    private func listenForOutputChanges() {
        guard !listening else { return }
        listening = true
        var address = AudioObjectPropertyAddress(
            mSelector: kAudioHardwarePropertyDefaultOutputDevice,
            mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
        AudioObjectAddPropertyListenerBlock(AudioObjectID(kAudioObjectSystemObject), &address, .main) { [weak self] _, _ in
            // Headphones plugged in or AirPods connected: rebuild the tap on the new device.
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { self?.start() }
        }
    }

    private static func defaultOutputUID() -> String? {
        var device = AudioObjectID(kAudioObjectUnknown)
        var size = UInt32(MemoryLayout<AudioObjectID>.size)
        var address = AudioObjectPropertyAddress(
            mSelector: kAudioHardwarePropertyDefaultOutputDevice,
            mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &address, 0, nil, &size, &device) == noErr
        else { return nil }
        var uid: Unmanaged<CFString>?
        size = UInt32(MemoryLayout<Unmanaged<CFString>?>.size)
        address.mSelector = kAudioDevicePropertyDeviceUID
        guard AudioObjectGetPropertyData(device, &address, 0, nil, &size, &uid) == noErr else { return nil }
        return uid?.takeRetainedValue() as String?
    }

    private static func nominalRate(_ device: AudioObjectID) -> Float? {
        var rate: Float64 = 0
        var size = UInt32(MemoryLayout<Float64>.size)
        var address = AudioObjectPropertyAddress(
            mSelector: kAudioDevicePropertyNominalSampleRate,
            mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
        guard AudioObjectGetPropertyData(device, &address, 0, nil, &size, &rate) == noErr, rate > 0 else { return nil }
        return Float(rate)
    }
}
