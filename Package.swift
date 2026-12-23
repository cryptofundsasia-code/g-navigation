// swift-tools-version: 5.7
import PackageDescription
let package = Package(
    name: "GNavigation",
    products: [.library(name: "GNavigation", targets: ["GNavigation"])],
    targets: [
        .target(name: "CGNav", path: "src", publicHeadersPath: "include"),
        .target(name: "GNavigation", dependencies: ["CGNav"], path: "apple")
    ],
    cLanguageStandard: .c99
)
