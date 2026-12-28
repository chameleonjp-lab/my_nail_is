import UIKit
import WebKit
import SwiftUI
import PhotosUI
import Photos
import UniformTypeIdentifiers
import ImageIO

@main
final class StudioApp: UIResponder, UIApplicationDelegate {}

final class StudioScene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = StudioController()
        self.window = window
        window.makeKeyAndVisible()
    }
}

typealias Reply = (Any?, String?) -> Void

@MainActor
final class MessageReceiver: NSObject, WKScriptMessageHandlerWithReply {
    weak var controller: StudioController?
    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage, replyHandler: @escaping Reply) {
        guard let controller, message.frameInfo.isMainFrame, StudioFiles.isPage(message.frameInfo.request.url),
              let body = message.body as? [String: Any], let action = body["action"] as? String else {
            return replyHandler(nil, "この操作はできません。")
        }
        controller.handle(action, value: body["value"] as? String, reply: replyHandler)
    }
}

final class StudioController: UIViewController, WKNavigationDelegate, WKUIDelegate,
                              PHPickerViewControllerDelegate, UIAdaptivePresentationControllerDelegate {
    private var browser: WKWebView!
    private var assets: StudioFiles!
    private var pending: Reply?
    private var busy = false
    private var recovery: UIButton?
    private var paletteURL: URL {
        URL.applicationSupportDirectory.appendingPathComponent("MyColors.json")
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 1, green: 0.985, blue: 0.98, alpha: 1)
        view.tintColor = UIColor(red: 0.52, green: 0.15, blue: 0.31, alpha: 1)
        do {
            guard let root = Bundle.main.url(forResource: "Studio", withExtension: nil) else {
                throw URLError(.fileDoesNotExist)
            }
            assets = try StudioFiles(root: root)
        } catch {
            let message = UILabel()
            message.text = "素材を読み込めません。アプリの更新をご確認ください。"
            message.numberOfLines = 0
            message.frame = view.bounds.insetBy(dx: 28, dy: 0)
            message.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            view.addSubview(message)
            return
        }
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = []
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = false
        configuration.setURLSchemeHandler(assets, forURLScheme: StudioFiles.scheme)
        let receiver = MessageReceiver()
        receiver.controller = self
        configuration.userContentController.addScriptMessageHandler(receiver, contentWorld: .page, name: "studio")
        let web = WKWebView(frame: .zero, configuration: configuration)
        browser = web
        web.translatesAutoresizingMaskIntoConstraints = false
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsLinkPreview = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.isOpaque = false
        web.backgroundColor = view.backgroundColor
        view.addSubview(web)
        let safe = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            web.leadingAnchor.constraint(equalTo: safe.leadingAnchor), web.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            web.topAnchor.constraint(equalTo: safe.topAnchor), web.bottomAnchor.constraint(equalTo: safe.bottomAnchor)
        ])
        #if DEBUG && targetEnvironment(simulator)
        SimulatorCheck.diagnostic("loading resources")
        #endif
        web.load(URLRequest(url: StudioFiles.entry))
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if StudioFiles.isPage(action.request.url), action.targetFrame?.isMainFrame == true {
            decisionHandler(.allow)
            return
        }
        decisionHandler(.cancel)
        if action.navigationType == .linkActivated, let url = action.request.url,
           url.scheme == "https", url.host != nil, action.sourceFrame.isMainFrame {
            UIApplication.shared.open(url)
        }
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        guard presentedViewController == nil else { return completionHandler() }
        let alert = UIAlertController(title: "Nail Studio", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "閉じる", style: .default) { _ in completionHandler() })
        present(alert, animated: true)
    }

    #if DEBUG && targetEnvironment(simulator)
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        SimulatorCheck.run(in: webView)
    }
    #endif

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { showRetry() }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { showRetry() }
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { showRetry() }
    }

    private func showRetry() {
        #if DEBUG && targetEnvironment(simulator)
        SimulatorCheck.diagnostic("showRetry")
        #endif
        guard recovery == nil else { return }
        let button = UIButton(type: .system)
        button.configuration = .bordered()
        button.configuration?.title = "表示が中断されました"
        button.configuration?.subtitle = "保存済みの作品一覧を開く"
        button.addAction(UIAction { [weak self] _ in
            self?.recovery?.removeFromSuperview()
            self?.recovery = nil
            self?.browser.load(URLRequest(url: StudioFiles.entry))
        }, for: .touchUpInside)
        recovery = button
        button.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(button)
        NSLayoutConstraint.activate([button.centerXAnchor.constraint(equalTo: view.centerXAnchor),
                                     button.centerYAnchor.constraint(equalTo: view.centerYAnchor)])
    }

    func handle(_ action: String, value: String?, reply: @escaping Reply) {
        guard !busy, presentedViewController == nil else { return reply(nil, "操作が終わるまでお待ちください。") }
        busy = true
        let done: Reply = { [weak self] result, error in
            self?.busy = false
            reply(result, error)
        }
        do {
            switch action {
            case "info":
                let license = try String(contentsOf: assets.root.appendingPathComponent("THREE-LICENSE.txt"), encoding: .utf8)
                let screen = StudioInfo(license: license) { [weak self] in self?.finishSheet(nil) }
                showSheet(screen, done)
            case "colors":
                let screen = ColorSheet(book: try ColorBook(file: paletteURL), picking: value == "pick") { [weak self] color in
                    self?.finishSheet(color)
                }
                showSheet(screen, done)
            case "keep":
                guard let color = StudioColor(value ?? "") else { return done(nil, "色を選んでください。") }
                var book = try ColorBook(file: paletteURL)
                try book.put(color, keep: true)
                UINotificationFeedbackGenerator().notificationOccurred(.success)
                done(true, nil)
            case "pick":
                var config = PHPickerConfiguration()
                config.selectionLimit = 1
                config.filter = .images
                let picker = PHPickerViewController(configuration: config)
                picker.delegate = self
                pending = done
                picker.presentationController?.delegate = self
                present(picker, animated: true)
            case "save", "share":
                guard let value, let png = Self.checkedPNG(value) else {
                    return done(nil, "画像を準備できませんでした。もう一度撮影してください。")
                }
                if action == "save" { save(png, done) } else { try share(png, done) }
            default:
                done(nil, "利用できない操作です。")
            }
        } catch { done(nil, "端末のデータを読み書きできません。空き容量をご確認ください。") }
    }

    private func showSheet<Content: View>(_ content: Content, _ done: @escaping Reply) {
        let host = UIHostingController(rootView: content)
        host.sheetPresentationController?.detents = [.medium(), .large()]
        host.sheetPresentationController?.prefersGrabberVisible = true
        host.presentationController?.delegate = self
        pending = done
        present(host, animated: true)
    }

    private func finishSheet(_ color: String?) {
        let done = pending
        pending = nil
        dismiss(animated: true) { done?(color ?? "", nil) }
    }

    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
        let done = pending
        pending = nil
        done?("", nil)
    }

    func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        let done = pending
        pending = nil
        picker.dismiss(animated: true) {
            guard let done else { return }
            guard let provider = results.first?.itemProvider else { return done("", nil) }
            provider.loadFileRepresentation(forTypeIdentifier: UTType.image.identifier) { url, _ in
                // The temporary URL is only valid for the lifetime of this callback.
                let photo = url.flatMap { try? PhotoSample(url: $0) }
                let data = photo?.png.base64EncodedString()
                DispatchQueue.main.async {
                    guard let photo, let data else { return done(nil, "この写真は読み込めませんでした。") }
                    done(["png": data, "colors": photo.swatches], nil)
                }
            }
        }
    }

    static func checkedPNG(_ string: String) -> Data? {
        guard string.utf8.count <= 12_000_000, let data = Data(base64Encoded: string),
              data.starts(with: [137,80,78,71,13,10,26,10]),
              let source = CGImageSourceCreateWithData(data as CFData, nil),
              CGImageSourceGetCount(source) == 1, CGImageSourceGetStatus(source) == .statusComplete,
              let info = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
              let w = info[kCGImagePropertyPixelWidth] as? Int,
              let h = info[kCGImagePropertyPixelHeight] as? Int,
              (w == 1200 && h == 1500) || (w == 1500 && h == 1000) else { return nil }
        return data
    }

    private func save(_ png: Data, _ done: @escaping Reply) {
        Task {
            let grant = await PHPhotoLibrary.requestAuthorization(for: .addOnly)
            guard grant == .authorized || grant == .limited else {
                return done(nil, "写真への追加が許可されていません。「共有」からファイルにも保存できます。")
            }
            do {
                try await PHPhotoLibrary.shared().performChanges {
                    let change = PHAssetCreationRequest.forAsset()
                    change.addResource(with: .photo, data: png, options: nil)
                }
                UINotificationFeedbackGenerator().notificationOccurred(.success)
                done(true, nil)
            } catch { done(nil, "写真に保存できません。端末の空き容量をご確認ください。") }
        }
    }

    private func share(_ png: Data, _ done: @escaping Reply) throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        let file = directory.appendingPathComponent("Nail-Studio.png")
        do { try png.write(to: file, options: .atomic) }
        catch { try? FileManager.default.removeItem(at: directory); throw error }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        if let pop = sheet.popoverPresentationController {
            pop.sourceView = view
            pop.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 70, width: 1, height: 1)
        }
        sheet.completionWithItemsHandler = { _, completed, _, error in
            try? FileManager.default.removeItem(at: directory)
            done(completed, error == nil ? nil : "共有できませんでした。")
        }
        present(sheet, animated: true)
    }
}
