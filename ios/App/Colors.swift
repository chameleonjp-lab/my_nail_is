import UIKit
import ImageIO
import UniformTypeIdentifiers

struct StudioColor: Identifiable, Equatable {
    let hex: String
    var id: String { hex }
    let red: Int, green: Int, blue: Int
    init?(_ string: String) {
        guard string.utf8.count == 7, string.first == "#", string.dropFirst().allSatisfy({ $0.isHexDigit }),
              let value = Int(string.dropFirst(), radix: 16) else { return nil }
        red = value >> 16
        green = (value >> 8) & 255
        blue = value & 255
        hex = string.uppercased()
    }
}

struct ColorBook {
    let file: URL
    private(set) var colors: [StudioColor] = []
    init(file: URL) throws {
        self.file = file
        if FileManager.default.fileExists(atPath: file.path) {
            let items = try JSONDecoder().decode([String].self, from: Data(contentsOf: file))
            colors = items.compactMap(StudioColor.init)
            guard items.count == colors.count else { throw CocoaError(.fileReadCorruptFile) }
        }
    }
    mutating func put(_ color: StudioColor, keep: Bool) throws {
        var next = colors.filter { $0 != color }
        if keep { next.insert(color, at: 0) }
        try FileManager.default.createDirectory(at: file.deletingLastPathComponent(),
                                                withIntermediateDirectories: true)
        try JSONEncoder().encode(next.map(\.hex)).write(to: file, options: [.atomic, .completeFileProtection])
        colors = next
    }
}

struct PhotoSample {
    let png: Data
    let swatches: [String]

    // Decode a small, oriented copy. No PhotoKit identifier or original metadata
    // crosses into the editor and no input image is written to the app's files.
    init(url: URL) throws {
        let options = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceCreateThumbnailWithTransform: true,
            kCGImageSourceThumbnailMaxPixelSize: 1100,
            kCGImageSourceShouldCacheImmediately: true
        ] as CFDictionary
        guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
              let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options) else {
            throw CocoaError(.fileReadCorruptFile)
        }
        try self.init(image: image)
    }

    init(image: CGImage) throws {
        let data = NSMutableData()
        guard let target = CGImageDestinationCreateWithData(data, UTType.png.identifier as CFString, 1, nil) else {
            throw CocoaError(.fileWriteUnknown)
        }
        CGImageDestinationAddImage(target, image, nil)
        guard CGImageDestinationFinalize(target) else { throw CocoaError(.fileWriteUnknown) }
        png = data as Data
        swatches = Self.sample(image)
    }

    private struct Bin {
        var r = 0, g = 0, b = 0, n = 0
        var rgb: [Int] { [r/n, g/n, b/n] }
    }

    // Cluster nearby sRGB values, then retain frequent and visually distinct hues.
    static func sample(_ image: CGImage) -> [String] {
        let size = 72
        var rgba = [UInt8](repeating: 0, count: size * size * 4)
        guard let space = CGColorSpace(name: CGColorSpace.sRGB) else { return [] }
        let drawn = rgba.withUnsafeMutableBytes { buffer -> Bool in
            guard let ctx = CGContext(data: buffer.baseAddress, width: size, height: size, bitsPerComponent: 8,
                bytesPerRow: size*4, space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue |
                    CGBitmapInfo.byteOrder32Big.rawValue) else { return false }
            ctx.interpolationQuality = .high
            ctx.draw(image, in: CGRect(x: 0, y: 0, width: size, height: size))
            return true
        }
        guard drawn else { return [] }
        var bins = [Int: Bin]()
        for i in stride(from: 0, to: rgba.count, by: 4) {
            let a = Int(rgba[i + 3])
            guard a >= 240 else { continue }
            let r = Int(rgba[i]) * 255 / a, g = Int(rgba[i+1]) * 255 / a, b = Int(rgba[i+2]) * 255 / a
            let k = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5)
            var bin = bins[k, default: Bin()]
            bin.n += 1
            bin.r += r
            bin.g += g
            bin.b += b
            bins[k] = bin
        }
        let sorted = bins.sorted { $0.value.n == $1.value.n ? $0.key < $1.key : $0.value.n > $1.value.n }
        var result = [[Int]]()
        for item in sorted where item.value.n >= 3 {
            let c = item.value.rgb
            let tooClose = result.contains { old in
                let r = c[0] - old[0], g = c[1] - old[1], b = c[2] - old[2]
                return r*r + g*g + b*b < 42*42
            }
            if !tooClose { result.append(c) }
            if result.count == 5 { break }
        }
        return result.map { String(format: "#%02X%02X%02X", $0[0], $0[1], $0[2]) }
    }
}
