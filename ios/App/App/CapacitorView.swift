import SwiftUI
import Capacitor

/// Registers the app's own backup plugin. Capacitor only auto-registers packaged plugins, so the local one is added
/// once the bridge exists, before the web view loads the page.
class RecoveryBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(DeviceProtectionPlugin())
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        RecoveryBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
