import Foundation
import Capacitor
import Security

// Kalıcı yedek (6 Aralık 2026): oyunun ilerlemesi ve satın alınan akçe yalnız WebView localStorage'ındaydı;
// uygulama silinince kayboluyordu (tüketilebilir akçe App Store'dan geri yüklenemez). Bu eklenti veriyi
// iOS Anahtar Zinciri'ne (Keychain) yazar: anahtar zinciri kayıtları uygulama silinse de kalır.
//  - sync=false: yalnız bu cihazda (tam kayıt). Şifreli cihaz yedeğine de girer.
//  - sync=true : iCloud Anahtar Zinciri açıksa kullanıcının diğer cihazlarına da taşınır.
// Ek yetki (entitlement) gerektirmez: uygulamanın kendi varsayılan anahtar zinciri grubunu kullanır.
// Mantık (ne zaman geri yüklenir, ne yazılır) vault.js'te; burada yalnız güvenli oku/yaz/sil.
@objc(VaultPlugin)
public class VaultPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "VaultPlugin"
    public let jsName = "Vault"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remove", returnType: CAPPluginReturnPromise)
    ]

    private let service = "com.rakuappdigital.sadrazam.vault"
    // Tüm anahtar zinciri işlemleri tek sıralı kuyrukta: art arda gelen yazmalar birbirini ezmesin
    private let queue = DispatchQueue(label: "com.rakuappdigital.sadrazam.vault", qos: .userInitiated)

    private func baseQuery(_ key: String, _ sync: Bool) -> [String: Any] {
        return [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: key,
            kSecAttrSynchronizable as String: sync ? kCFBooleanTrue as Any : kCFBooleanFalse as Any
        ]
    }

    @objc func get(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), !key.isEmpty else { call.reject("key gerekli"); return }
        let sync = call.getBool("sync") ?? false
        queue.async {
            var query = self.baseQuery(key, sync)
            query[kSecReturnData as String] = kCFBooleanTrue
            query[kSecMatchLimit as String] = kSecMatchLimitOne
            var result: AnyObject?
            let status = SecItemCopyMatching(query as CFDictionary, &result)
            if status == errSecSuccess, let data = result as? Data, let text = String(data: data, encoding: .utf8) {
                call.resolve(["value": text])
            } else if status == errSecItemNotFound {
                call.resolve([:])
            } else {
                call.reject("Anahtar zinciri okunamadı (\(status))")
            }
        }
    }

    @objc func set(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), !key.isEmpty, let value = call.getString("value") else { call.reject("key/value gerekli"); return }
        let sync = call.getBool("sync") ?? false
        queue.async {
            let query = self.baseQuery(key, sync)
            let attributes: [String: Any] = [
                kSecValueData as String: Data(value.utf8),
                kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlock
            ]
            var status = SecItemUpdate(query as CFDictionary, attributes as CFDictionary)
            if status == errSecItemNotFound {
                var add = query
                add.merge(attributes) { _, new in new }
                status = SecItemAdd(add as CFDictionary, nil)
            }
            if status == errSecSuccess { call.resolve() } else { call.reject("Anahtar zincirine yazılamadı (\(status))") }
        }
    }

    @objc func remove(_ call: CAPPluginCall) {
        guard let key = call.getString("key"), !key.isEmpty else { call.reject("key gerekli"); return }
        let sync = call.getBool("sync") ?? false
        queue.async {
            let status = SecItemDelete(self.baseQuery(key, sync) as CFDictionary)
            if status == errSecSuccess || status == errSecItemNotFound { call.resolve() } else { call.reject("Anahtar zincirinden silinemedi (\(status))") }
        }
    }
}
