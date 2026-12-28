import Foundation
import WebKit

/// This is a local URL namespace. No socket, localhost server or remote fallback.
final class StudioFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "nailstudio"
    static let entry = URL(string: "nailstudio://studio.local/index.html")!
    let root: URL
    private var files: [String: URL] = [:]

    init(root: URL) throws {
        self.root = root
        super.init()
        let fixed = ["index.html", "phone.css", "phone.js", "studio.js", "style.css",
                     "film-controls.css", "Salon_L.glb", "Salon_R.glb", "L.json", "R.json",
                     "book.json", "arts.webp", "samples.webp", "guide.mp4", "guide.webp",
                     "technique.mp4", "technique.webp", "THREE-LICENSE.txt"]
        for name in fixed {
            let file = root.appendingPathComponent(name)
            guard FileManager.default.fileExists(atPath: file.path) else { throw URLError(.fileDoesNotExist) }
            files["/" + name] = file
        }
        for file in try FileManager.default.contentsOfDirectory(at: root.appendingPathComponent("sets"), includingPropertiesForKeys: nil)
          where file.pathExtension == "webp" {
            files["/sets/" + file.lastPathComponent] = file
        }
    }

    static func isPage(_ url: URL?) -> Bool {
        guard let url, url.scheme == scheme, url.host == entry.host, url.port == nil,
              url.user == nil, url.password == nil, url.query == nil else { return false }
        return url.path == entry.path
    }

    private let mime = [
        "html":"text/html; charset=utf-8", "css":"text/css; charset=utf-8",
        "js":"text/javascript; charset=utf-8", "txt":"text/plain; charset=utf-8",
        "json":"application/json", "glb":"model/gltf-binary", "mp4":"video/mp4", "webp":"image/webp"
    ]

    // Single HTTP byte ranges, including the suffix and open-ended forms used for seeking.
    static func range(_ header: String, count: Int) -> Range<Int>? {
        guard count > 0, header.hasPrefix("bytes=") else { return nil }
        let parts = header.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false)
        guard parts.count == 2, parts.allSatisfy({ part in part.allSatisfy { $0.isNumber } }) else { return nil }
        if parts[0].isEmpty {
            guard let length = Int(parts[1]), length > 0 else { return nil }
            return max(0, count - length)..<count
        }
        guard let first = Int(parts[0]), first >= 0, first < count else { return nil }
        if parts[1].isEmpty { return first..<count }
        guard let end = Int(parts[1]), end >= first else { return nil }
        return first..<(min(end, count - 1) + 1)
    }

    // WKWebView calls start and stop on the same thread. Complete synchronously so
    // that no delayed reply can arrive after WebKit has cancelled a request.
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let request = task.request
        guard let url = request.url, url.scheme == Self.scheme, url.host == Self.entry.host,
              url.port == nil, url.user == nil, url.password == nil,
              request.httpMethod == "GET" || request.httpMethod == "HEAD",
              let file = files[url.path], let type = mime[file.pathExtension] else {
            task.didFailWithError(URLError(.unsupportedURL))
            return
        }
        do {
            let bytes = try Data(contentsOf: file, options: .mappedIfSafe)
            var headers = ["Content-Type": type, "Accept-Ranges": "bytes",
                           "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"]
            if file.pathExtension == "html" {
                headers["Content-Security-Policy"] = "default-src 'none'; script-src 'self' nailstudio:; style-src 'self' nailstudio: 'unsafe-inline'; img-src 'self' nailstudio: data: blob:; media-src 'self' nailstudio: blob:; connect-src 'self' nailstudio: blob: data:; base-uri 'none'; form-action 'none'"
            }
            var status = 200
            var part = 0..<bytes.count
            if let requested = request.value(forHTTPHeaderField: "Range") {
                if let slice = Self.range(requested, count: bytes.count) {
                    part = slice
                    headers["Content-Range"] = "bytes \(slice.lowerBound)-\(slice.upperBound-1)/\(bytes.count)"
                    status = 206
                } else {
                    part = 0..<0
                    headers["Content-Range"] = "bytes */\(bytes.count)"
                    status = 416
                }
            }
            headers["Content-Length"] = String(part.count)
            guard let response = HTTPURLResponse(url: url, statusCode: status,
                                                  httpVersion: "HTTP/1.1", headerFields: headers) else {
                throw URLError(.badServerResponse)
            }
            task.didReceive(response)
            if request.httpMethod != "HEAD", !part.isEmpty {
                task.didReceive(part.count == bytes.count ? bytes : bytes.subdata(in: part))
            }
            task.didFinish()
        } catch { task.didFailWithError(error) }
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
