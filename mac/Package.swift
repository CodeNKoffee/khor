// swift-tools-version:5.9
import PackageDescription

let package = Package(
    name: "Khor",
    platforms: [.macOS(.v14)],
    targets: [
        .executableTarget(
            name: "Khor",
            path: "Sources/Khor",
            linkerSettings: [
                .linkedFramework("AppKit"),
                .linkedFramework("WebKit"),
                .linkedFramework("ScreenCaptureKit"),
                .linkedFramework("CoreAudio"),
                .linkedFramework("Network"),
                .linkedFramework("ServiceManagement"),
            ]
        )
    ]
)
