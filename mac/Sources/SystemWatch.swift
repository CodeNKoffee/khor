import AppKit
import CoreAudio
import IOKit.ps

/// Watches things that need no special permission: the frontmost app, whether the microphone is in use
/// (a call), how long you've been idle, and whether the Mac is on battery.
final class SystemWatch {
    var onApp: ((String, String) -> Void)?
    var onMic: ((Bool) -> Void)?
    var onIdle: ((Double) -> Void)?
    var onPower: ((Bool) -> Void)?

    private var micInUse = false
    private var onBattery: Bool?
    private var timer: Timer?

    func start() {
        NSWorkspace.shared.notificationCenter.addObserver(
            forName: NSWorkspace.didActivateApplicationNotification, object: nil, queue: .main
        ) { [weak self] note in
            guard let app = note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication else { return }
            self?.onApp?(app.bundleIdentifier ?? "", app.localizedName ?? "")
        }
        sendFrontmost()
        timer = Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in self?.tick() }
        tick()
    }

    func sendFrontmost() {
        if let front = NSWorkspace.shared.frontmostApplication {
            onApp?(front.bundleIdentifier ?? "", front.localizedName ?? "")
        }
    }

    func resendAll() {
        sendFrontmost()
        onMic?(micInUse)
        if let onBattery { onPower?(onBattery) }
    }

    private func tick() {
        let mic = Self.defaultInputRunning()
        if mic != micInUse { micInUse = mic; onMic?(mic) }
        onIdle?(Self.idleSeconds())
        let battery = Self.onBatteryPower()
        if battery != onBattery { onBattery = battery; onPower?(battery) }
    }

    private static func idleSeconds() -> Double {
        let kinds: [CGEventType] = [.mouseMoved, .keyDown, .leftMouseDown, .rightMouseDown, .scrollWheel]
        return kinds.map { CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: $0) }.min() ?? 0
    }

    private static func defaultInputRunning() -> Bool {
        var device = AudioObjectID(kAudioObjectUnknown)
        var size = UInt32(MemoryLayout<AudioObjectID>.size)
        var address = AudioObjectPropertyAddress(
            mSelector: kAudioHardwarePropertyDefaultInputDevice,
            mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &address, 0, nil, &size, &device) == noErr,
              device != kAudioObjectUnknown else { return false }
        var running: UInt32 = 0
        size = UInt32(MemoryLayout<UInt32>.size)
        address.mSelector = kAudioDevicePropertyDeviceIsRunningSomewhere
        guard AudioObjectGetPropertyData(device, &address, 0, nil, &size, &running) == noErr else { return false }
        return running != 0
    }

    private static func onBatteryPower() -> Bool {
        guard let info = IOPSCopyPowerSourcesInfo()?.takeRetainedValue(),
              let type = IOPSGetProvidingPowerSourceType(info)?.takeUnretainedValue() else { return false }
        return (type as String) == kIOPSBatteryPowerValue
    }
}
