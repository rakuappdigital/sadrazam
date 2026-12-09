import Capacitor

class MainViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(GameCenterPlugin())
        bridge?.registerPluginInstance(VaultPlugin()) // kalıcı yedek (anahtar zinciri) — vault.js
    }
}
