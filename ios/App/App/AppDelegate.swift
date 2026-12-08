import UIKit
import Capacitor
import AVFoundation

/* AQUA KARAKURI 🩵 — iOS app entry point (TestFlight Build 1 準備).
 *
 * 1. アプリのデリゲート（Capacitor テンプレート + オーディオセッション）
 * 2. AquaBridgeViewController — このアプリの Capacitor ビューコントローラ
 * 3. AquaHapticsPlugin — ネイティブの触覚（Web の navigator.vibrate は Safari で動かない）
 *
 * 課金・通信・外部SDKは入れていない。追加費用0円。
 */

@main
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // BGM と効果音を WebAudio から鳴らす。他アプリの音楽を止めない ambient。
        do {
            try AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default, options: [.mixWithOthers])
            try AVAudioSession.sharedInstance().setActive(true)
        } catch {
            // 音が出なくてもアプリは動く（失敗は致命ではない）
        }
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) { }

    func applicationDidEnterBackground(_ application: UIApplication) { }

    func applicationWillEnterForeground(_ application: UIApplication) {
        try? AVAudioSession.sharedInstance().setActive(true)
    }

    func applicationDidBecomeActive(_ application: UIApplication) { }

    func applicationWillTerminate(_ application: UIApplication) { }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

/// このアプリのブリッジ。WebView が最初のページを読む前にプラグインを渡す。
final class AquaBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(AquaHapticsPlugin())
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        // セーフエリアは CSS（viewport-fit=cover + env(safe-area-inset-*)）で扱う。
        view.backgroundColor = UIColor(red: 0.027, green: 0.365, blue: 0.525, alpha: 1)
        webView?.scrollView.bounces = false
        webView?.allowsBackForwardNavigationGestures = false
        if #available(iOS 11.0, *) {
            webView?.scrollView.contentInsetAdjustmentBehavior = .never
        }
    }
}

/// ネイティブの触覚。JS 側は Capacitor.Plugins.AquaHaptics.impact({style}) を呼び、
/// 無い環境（Safari・Android WebView）では navigator.vibrate にフォールバックする。
@objc(AquaHapticsPlugin)
public class AquaHapticsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "AquaHapticsPlugin"
    public let jsName = "AquaHaptics"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "impact", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "selection", returnType: CAPPluginReturnPromise)
    ]

    @objc public func impact(_ call: CAPPluginCall) {
        let style = call.getString("style") ?? "light"
        DispatchQueue.main.async {
            switch style {
            case "success":
                UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "warning":
                UINotificationFeedbackGenerator().notificationOccurred(.warning)
            case "error":
                UINotificationFeedbackGenerator().notificationOccurred(.error)
            case "heavy":
                UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
            case "medium":
                UIImpactFeedbackGenerator(style: .medium).impactOccurred()
            default:
                UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
            call.resolve(["ok": true])
        }
    }

    @objc public func selection(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            UISelectionFeedbackGenerator().selectionChanged()
            call.resolve(["ok": true])
        }
    }
}
