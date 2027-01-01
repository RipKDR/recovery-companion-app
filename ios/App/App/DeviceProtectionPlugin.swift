import Foundation
import UIKit
import Capacitor
import CryptoKit
import AuthenticationServices
import Security

/**
 Encrypted backups on iPhone. Same .enc envelope as the web export and the Android Keystore twin: AES-GCM with the
 member's passphrase-derived key, two rotating copies in "Recovery Companion" in their own Google Drive.
 App lock is not implemented on iPhone yet: status reports lockAvailable false so Settings hides that switch.
 */
@objc(DeviceProtectionPlugin)
public class DeviceProtectionPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "DeviceProtectionPlugin"
    public let jsName = "DeviceProtection"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setLock", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "chooseFolder", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "connectDrive", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listDriveBackups", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readDriveBackup", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "configure", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "writeBackup", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "disableBackups", returnType: CAPPluginReturnPromise)
    ]

    @MainActor private lazy var drive = DriveClient()
    @MainActor private lazy var store = BackupStore(drive: drive)
    @MainActor private var busy = false

    @objc public func status(_ call: CAPPluginCall) {
        Task { @MainActor in
            call.resolve([
                "secure": false, "lockEnabled": false, "locked": !UIApplication.shared.isProtectedDataAvailable,
                "enabled": store.enabled, "lastSaved": store.lastSaved, "failed": store.failed,
                "destination": store.kind, "driveAvailable": DriveClient.configured,
                "driveConnected": drive.connected, "lockAvailable": false, "folderAvailable": false
            ])
        }
    }

    // Capacitor invokes methods on a background queue. Keep account changes, rotation and stop mutually exclusive.
    private func run(_ call: CAPPluginCall, _ message: String, _ action: @escaping @MainActor () async throws -> PluginCallResultData) {
        Task { @MainActor in
            guard !busy, UIApplication.shared.isProtectedDataAvailable,
                  bridge?.config.loggingEnabled == false, bridge?.config.isWebDebuggable == false else {
                call.reject(message)
                return
            }
            busy = true
            defer { busy = false }
            do { call.resolve(try await action()) }
            catch DriveError.cancelled { call.reject("Cancelled", "CANCELLED") }
            catch { call.reject(message) }
        }
    }

    @objc public func setLock(_ call: CAPPluginCall) {
        call.reject("App lock is not available on iPhone yet")
    }

    @objc public func chooseFolder(_ call: CAPPluginCall) {
        call.reject("Choose Encrypted backup to save a file on iPhone.")
    }

    @objc public func connectDrive(_ call: CAPPluginCall) {
        run(call, "Not connected") { [self] in
            try await drive.authorize(presenting: bridge?.viewController)
            return [:]
        }
    }

    @objc public func listDriveBackups(_ call: CAPPluginCall) {
        run(call, "Could not reach Google Drive") { [self] in
            ["backups": try await drive.list()]
        }
    }

    @objc public func readDriveBackup(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), id.range(of: "^[A-Za-z0-9_-]+$", options: .regularExpression) != nil else {
            call.reject("Choose a backup")
            return
        }
        run(call, "Could not reach Google Drive") { [self] in
            let bytes = try await drive.download(id)
            return ["data": bytes.base64EncodedString()]
        }
    }

    @objc public func configure(_ call: CAPPluginCall) {
        guard call.getString("destination") == "drive", let salt = call.getString("salt"),
              let encoded = call.getString("key"), let key = Data(base64Encoded: encoded),
              let data = call.getString("data") else {
            call.reject("Could not verify backup")
            return
        }
        run(call, "Could not verify backup") { [self] in
            try await store.enableDrive(salt: salt, key: key, data: data)
            return [:]
        }
    }

    @objc public func writeBackup(_ call: CAPPluginCall) {
        guard let data = call.getString("data") else {
            call.reject("Could not verify backup")
            return
        }
        run(call, "Could not verify backup") { [self] in
            try await store.save(data: data)
            return [:]
        }
    }

    @objc public func disableBackups(_ call: CAPPluginCall) {
        run(call, "Could not stop backups") { [self] in
            try store.disable()
            return [:]
        }
    }
}

enum DriveError: Error {
    case unavailable, cancelled, reconnect, failed
}

enum BackupError: Error {
    case state, invalid, verify
}

struct Keychain {
    let service: String

    func read(_ account: String) -> Data? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var result: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        return status == errSecSuccess ? result as? Data : nil
    }

    func write(_ account: String, _ value: Data?) throws {
        let base: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account
        ]
        guard let value else {
            let status = SecItemDelete(base as CFDictionary)
            guard status == errSecSuccess || status == errSecItemNotFound else { throw BackupError.state }
            return
        }
        let values: [String: Any] = [kSecValueData as String: value,
                                    kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly]
        let status = SecItemUpdate(base as CFDictionary, values as CFDictionary)
        if status == errSecItemNotFound {
            var item = base
            item.merge(values) { _, new in new }
            guard SecItemAdd(item as CFDictionary, nil) == errSecSuccess else { throw BackupError.state }
        } else if status != errSecSuccess { throw BackupError.state }
    }
}

enum BackupCrypto {
    static func encrypt(key: Data, salt: String, plaintext: Data) throws -> Data {
        let sealed = try AES.GCM.seal(plaintext, using: SymmetricKey(data: key))
        var body = sealed.ciphertext
        body.append(sealed.tag)
        let envelope: [String: Any] = [
            "version": 1,
            "salt": salt,
            "iv": sealed.nonce.withUnsafeBytes { Data($0) }.base64EncodedString(),
            "data": body.base64EncodedString()
        ]
        return try JSONSerialization.data(withJSONObject: envelope)
    }
}

@MainActor
final class BackupStore {
    private let defaults = UserDefaults.standard
    private let keychain = Keychain(service: "app.recoverycompanion.backup")
    private let drive: DriveClient
    private var lastSnapshot: Data?

    init(drive: DriveClient) {
        self.drive = drive
    }

    var kind: String { defaults.string(forKey: "rc.backup.kind") ?? "" }
    var enabled: Bool { !kind.isEmpty }
    var failed: Bool { defaults.bool(forKey: "rc.backup.failed") }
    var lastSaved: Double { defaults.double(forKey: "rc.backup.saved") }

    private func setOrClear(_ value: String?, _ key: String) {
        if let value { defaults.set(value, forKey: key) } else { defaults.removeObject(forKey: key) }
    }

    private func digest(_ data: Data) -> String {
        Data(SHA256.hash(data: data)).base64EncodedString()
    }

    private func matches(_ id: String, _ expected: String?, _ folder: String) async throws -> Bool {
        guard let expected else { return false }
        if let answer = try await drive.holds(id, sha256: expected, folder: folder) { return answer }
        // Any other answer: read the file itself, which also handles a missing file and errors.
        guard let remote = try await drive.digest(id) else { return false }
        return remote == expected
    }

    func enableDrive(salt: String, key: Data, data: String) async throws {
        guard !enabled else { throw BackupError.state }
        guard key.count == 32, Data(base64Encoded: salt)?.count == 16 else { throw BackupError.invalid }
        guard drive.connected else { throw BackupError.state }
        try keychain.write("key", key)
        do {
            try await write(kind: "drive", salt: salt, data: data)
        } catch {
            for key in defaults.dictionaryRepresentation().keys where key.hasPrefix("rc.backup.") {
                defaults.removeObject(forKey: key)
            }
            try keychain.write("key", nil)
            throw error
        }
    }

    func save(data: String) async throws {
        guard enabled else { throw BackupError.state }
        do {
            try await write(kind: kind, salt: defaults.string(forKey: "rc.backup.salt") ?? "", data: data)
        } catch {
            defaults.set(true, forKey: "rc.backup.failed")
            throw error
        }
    }

    // Two rotating files. Never overwrite the only good copy; check the new one's SHA-256 before calling it saved.
    private func write(kind: String, salt: String, data: String) async throws {
        let expected = defaults.string(forKey: "rc.backup.driveFolder")
        guard !enabled || expected != nil else { throw BackupError.state }
        let folder = try await drive.folderForSave(expected: expected)
        let current = defaults.string(forKey: "rc.backup.current")
        let previous = defaults.string(forKey: "rc.backup.previous")
        let checksum = defaults.string(forKey: "rc.backup.checksum")
        var good = false
        if let current { good = try await matches(current, checksum, folder) }
        let plain = Data(data.utf8)
        let snapshot = Data(SHA256.hash(data: plain))
        if good && !failed && snapshot == lastSnapshot { return }
        guard let key = keychain.read("key"), key.count == 32 else { throw BackupError.invalid }
        let envelope = try await Task.detached(priority: .utility) {
            try BackupCrypto.encrypt(key: key, salt: salt, plaintext: plain)
        }.value
        let check = digest(envelope)
        let olderChecksum = defaults.string(forKey: "rc.backup.olderChecksum")
        var olderGood = false
        if let previous, previous != current { olderGood = try await matches(previous, olderChecksum, folder) }
        let reuse = good && olderGood
        var target: String
        var created = false
        if reuse, let previous {
            target = previous
        } else {
            target = try await drive.createFile(folder: folder, name: "copy-\(UUID().uuidString.lowercased()).enc", payload: envelope)
            created = true
        }
        if target == current || (!reuse && target == previous) { throw BackupError.state }
        do {
            if reuse { try await drive.updateFile(target, folder: folder, payload: envelope) }
            guard try await matches(target, check, folder) else { throw BackupError.verify }
        } catch {
            if created { try? await drive.deleteFile(target) }
            throw error
        }
        defaults.set(folder, forKey: "rc.backup.driveFolder")
        defaults.set(kind, forKey: "rc.backup.kind")
        defaults.set(salt, forKey: "rc.backup.salt")
        setOrClear(good ? current : (olderGood ? previous : nil), "rc.backup.previous")
        setOrClear(good ? checksum : (olderGood ? olderChecksum : nil), "rc.backup.olderChecksum")
        defaults.set(target, forKey: "rc.backup.current")
        defaults.set(check, forKey: "rc.backup.checksum")
        defaults.set(Date().timeIntervalSince1970 * 1000, forKey: "rc.backup.saved")
        defaults.set(false, forKey: "rc.backup.failed")
        lastSnapshot = snapshot
    }

    func disable() throws {
        try drive.forget()
        try keychain.write("key", nil)
        for key in defaults.dictionaryRepresentation().keys where key.hasPrefix("rc.backup.") {
            defaults.removeObject(forKey: key)
        }
        lastSnapshot = nil
    }
}

@MainActor
final class DriveClient {
    static let scope = "https://www.googleapis.com/auth/drive.file"
    private static let folderName = "Recovery Companion"
    private static let filesURL = "https://www.googleapis.com/drive/v3/files"
    private static let uploadURL = "https://www.googleapis.com/upload/drive/v3/files"
    private static let tokenURL = "https://oauth2.googleapis.com/token"

    private let keychain = Keychain(service: "app.recoverycompanion.drive")
    private var accessToken: String?
    private var accessExpiry = Date.distantPast
    private static var running: ASWebAuthenticationSession?
    // Never forward credentials or encrypted files through an HTTP redirect.
    private final class NoRedirects: NSObject, URLSessionTaskDelegate {
        func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
                        newRequest request: URLRequest) async -> URLRequest? { nil }
    }
    private static let transport = URLSession(configuration: .ephemeral, delegate: NoRedirects(), delegateQueue: nil)

    func forget() throws {
        try keychain.write("refresh", nil)
        accessToken = nil
        accessExpiry = .distantPast
    }

    static var clientID: String? {
        guard let value = Bundle.main.object(forInfoDictionaryKey: "GoogleOAuthClientID") as? String,
              value.hasSuffix(".apps.googleusercontent.com"), value.count > 30 else { return nil }
        return value
    }

    static var configured: Bool { clientID != nil }

    private static var reversedClientID: String {
        guard let id = clientID else { return "" }
        return "com.googleusercontent.apps." + id.replacingOccurrences(of: ".apps.googleusercontent.com", with: "")
    }

    var connected: Bool { accessToken != nil && Date() < accessExpiry }

    // The consent screen is Google's; the token lives in memory and the refresh token stays in the Keychain.
    @MainActor
    func authorize(presenting: UIViewController?) async throws {
        guard let client = DriveClient.clientID else { throw DriveError.unavailable }
        let verifier = try DriveClient.random(64)
        let state = try DriveClient.random(32)
        let challenge = DriveClient.base64URL(Data(SHA256.hash(data: Data(verifier.utf8))))
        var components = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")
        components?.queryItems = [
            URLQueryItem(name: "client_id", value: client),
            URLQueryItem(name: "redirect_uri", value: "\(DriveClient.reversedClientID):/oauth2redirect"),
            URLQueryItem(name: "response_type", value: "code"),
            URLQueryItem(name: "state", value: state),
            URLQueryItem(name: "scope", value: DriveClient.scope),
            URLQueryItem(name: "code_challenge", value: challenge),
            URLQueryItem(name: "code_challenge_method", value: "S256"),
            URLQueryItem(name: "access_type", value: "offline")
        ]
        guard let url = components?.url else { throw DriveError.unavailable }
        let callback = try await DriveClient.session(url: url, presenter: presenting)
        let reply = URLComponents(url: callback, resolvingAgainstBaseURL: false)?.queryItems ?? []
        guard callback.scheme == DriveClient.reversedClientID, callback.host == nil, callback.path == "/oauth2redirect",
              reply.filter({ $0.name == "state" }).map(\.value) == [state] else { throw DriveError.failed }
        if reply.contains(where: { $0.name == "error" && $0.value == "access_denied" }) { throw DriveError.cancelled }
        guard let code = reply.first(where: { $0.name == "code" })?.value, !code.isEmpty else { throw DriveError.failed }
        let body = try await DriveClient.tokenRequest([
            "grant_type": "authorization_code",
            "code": code,
            "client_id": client,
            "redirect_uri": "\(DriveClient.reversedClientID):/oauth2redirect",
            "code_verifier": verifier
        ])
        try accept(body, interactive: true)
    }

    private func accept(_ body: [String: Any], interactive: Bool) throws {
        guard let token = body["access_token"] as? String, !token.isEmpty else { throw DriveError.reconnect }
        if let scopes = body["scope"] as? String, !scopes.components(separatedBy: " ").contains(DriveClient.scope) {
            throw DriveError.reconnect
        }
        if let refresh = body["refresh_token"] as? String, !refresh.isEmpty {
            try keychain.write("refresh", Data(refresh.utf8))
        } else if interactive {
            // A different account may have been selected. Never revive the previous account's grant.
            try keychain.write("refresh", nil)
        }
        accessToken = token
        let seconds = (body["expires_in"] as? Double) ?? 3600
        accessExpiry = Date().addingTimeInterval(max(0, seconds - 60))
    }

    private func refresh() async throws {
        guard let client = DriveClient.clientID,
              let stored = keychain.read("refresh"),
              let token = String(data: stored, encoding: .utf8) else { throw DriveError.reconnect }
        let body = try await DriveClient.tokenRequest([
            "grant_type": "refresh_token",
            "refresh_token": token,
            "client_id": client
        ])
        try accept(body, interactive: false)
    }

    func token() async throws -> String {
        if connected, let token = accessToken { return token }
        try await refresh()
        guard let token = accessToken else { throw DriveError.reconnect }
        return token
    }

    private static func random(_ size: Int) throws -> String {
        var bytes = [UInt8](repeating: 0, count: size)
        guard SecRandomCopyBytes(kSecRandomDefault, size, &bytes) == errSecSuccess else { throw DriveError.failed }
        return base64URL(Data(bytes))
    }

    private static func base64URL(_ data: Data) -> String {
        data.base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }

    private final class Presenter: NSObject, ASWebAuthenticationPresentationContextProviding {
        private let anchor: UIViewController
        init(_ anchor: UIViewController) { self.anchor = anchor }
        func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
            anchor.view.window ?? ASPresentationAnchor()
        }
    }

    @MainActor
    private static func session(url: URL, presenter: UIViewController?) async throws -> URL {
        guard let anchor = presenter, anchor.view.window != nil, running == nil else { throw DriveError.unavailable }
        // ASWebAuthenticationSession only holds a weak reference to its presentation provider.
        let provider = Presenter(anchor)
        defer { running = nil; withExtendedLifetime(provider) {} }
        return try await withCheckedThrowingContinuation { continuation in
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: reversedClientID) { callback, error in
                if let callback {
                    continuation.resume(returning: callback)
                } else if let authError = error as? ASWebAuthenticationSessionError, authError.code == .canceledLogin {
                    continuation.resume(throwing: DriveError.cancelled)
                } else {
                    continuation.resume(throwing: error ?? DriveError.cancelled)
                }
            }
            session.presentationContextProvider = provider
            session.prefersEphemeralWebBrowserSession = false
            running = session
            if !session.start() {
                continuation.resume(throwing: DriveError.unavailable)
            }
        }
    }

    private static func tokenRequest(_ fields: [String: String]) async throws -> [String: Any] {
        var request = URLRequest(url: URL(string: tokenURL)!)
        request.httpMethod = "POST"
        request.timeoutInterval = 60
        request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        var allowed = CharacterSet.alphanumerics
        allowed.insert(charactersIn: "-._~")
        let body = fields
            .map { "\($0.key)=\($0.value.addingPercentEncoding(withAllowedCharacters: allowed) ?? "")" }
            .joined(separator: "&")
        request.httpBody = Data(body.utf8)
        let (data, response) = try await DriveClient.transport.data(for: request)
        guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode),
              let json = try JSONSerialization.jsonObject(with: data) as? [String: Any] else {
            throw DriveError.reconnect
        }
        return json
    }

    private func url(_ base: String, _ query: [URLQueryItem]) -> URL {
        var components = URLComponents(string: base)
        components?.queryItems = query
        return components?.url ?? URL(string: base)!
    }

    private func send(_ url: URL, method: String, body: Data? = nil, contentType: String? = nil,
                      uploadSize: Int? = nil) async throws -> (HTTPURLResponse, Data) {
        let token = try await self.token()
        guard UIApplication.shared.isProtectedDataAvailable else { throw BackupError.state }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.timeoutInterval = 60
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        if let contentType { request.setValue(contentType, forHTTPHeaderField: "Content-Type") }
        if let uploadSize {
            request.setValue("application/octet-stream", forHTTPHeaderField: "X-Upload-Content-Type")
            request.setValue(String(uploadSize), forHTTPHeaderField: "X-Upload-Content-Length")
        }
        if let body { request.httpBody = body }
        let (data, response) = try await DriveClient.transport.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw DriveError.failed }
        if http.statusCode == 401 {
            accessToken = nil
            throw DriveError.reconnect
        }
        return (http, data)
    }

    private static func object(_ data: Data) -> [String: Any]? {
        (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]
    }

    // Merely browsing for a backup must never create a folder.
    private func findFolder() async throws -> String? {
        let q = "name='\(DriveClient.folderName)' and mimeType='application/vnd.google-apps.folder' and 'me' in owners and trashed=false"
        let list = url(DriveClient.filesURL, [
            URLQueryItem(name: "spaces", value: "drive"),
            URLQueryItem(name: "pageSize", value: "10"),
            URLQueryItem(name: "fields", value: "files(id,shared)"),
            URLQueryItem(name: "q", value: q)
        ])
        let (response, data) = try await send(list, method: "GET")
        guard response.statusCode == 200, let files = DriveClient.object(data)?["files"] as? [[String: Any]] else { throw DriveError.failed }
        if files.isEmpty { return nil }
        guard files.count == 1, files[0]["shared"] as? Bool == false,
              let id = files[0]["id"] as? String else { throw DriveError.failed }
        return id
    }

    func folderForSave(expected: String?) async throws -> String {
        let folder = try await findFolder()
        if let expected, folder != expected { throw DriveError.reconnect }
        if let folder { return folder }
        let meta = try JSONSerialization.data(withJSONObject: [
            "name": DriveClient.folderName,
            "mimeType": "application/vnd.google-apps.folder"
        ])
        let create = url(DriveClient.filesURL, [URLQueryItem(name: "fields", value: "id")])
        let (created, reply) = try await send(create, method: "POST", body: meta, contentType: "application/json; charset=UTF-8")
        guard created.statusCode == 200, let json = DriveClient.object(reply), let id = json["id"] as? String else {
            throw DriveError.failed
        }
        return id
    }

    // One resumable session for all sizes. No session URL is persisted, and a failed PUT is not a saved copy.
    private func upload(id: String?, metadata: Data, payload: Data) async throws -> String {
        let path = DriveClient.uploadURL + (id.map { "/" + $0 } ?? "")
        let start = url(path, [URLQueryItem(name: "uploadType", value: "resumable"), URLQueryItem(name: "fields", value: "id")])
        let (session, _) = try await send(start, method: id == nil ? "POST" : "PATCH", body: metadata,
                                          contentType: "application/json; charset=UTF-8", uploadSize: payload.count)
        guard session.statusCode == 200, let raw = session.value(forHTTPHeaderField: "Location"),
              let parts = URLComponents(string: raw), parts.scheme == "https", parts.host == "www.googleapis.com",
              parts.user == nil, parts.password == nil, parts.port == nil, parts.fragment == nil,
              parts.percentEncodedPath.range(of: "^/upload/drive/v3/files(/[A-Za-z0-9_-]+)?$", options: .regularExpression) != nil,
              parts.queryItems?.contains(where: { $0.name == "upload_id" && $0.value?.isEmpty == false }) == true,
              let location = parts.url else { throw DriveError.failed }
        let (response, data) = try await send(location, method: "PUT", body: payload, contentType: "application/octet-stream")
        guard (200..<300).contains(response.statusCode), let target = DriveClient.object(data)?["id"] as? String,
              target.range(of: "^[A-Za-z0-9_-]+$", options: .regularExpression) != nil,
              id == nil || target == id else { throw DriveError.failed }
        return target
    }

    func createFile(folder: String, name: String, payload: Data) async throws -> String {
        let meta = try JSONSerialization.data(withJSONObject: [
            "name": name,
            "mimeType": "application/octet-stream",
            "parents": [folder]
        ])
        return try await upload(id: nil, metadata: meta, payload: payload)
    }

    // Only a private copy of the member's own, still in the backup folder, is ever written over or counted.
    private static func usable(_ file: [String: Any], in folder: String) -> Bool {
        guard file["shared"] as? Bool == false, file["trashed"] as? Bool == false, file["ownedByMe"] as? Bool == true,
              (file["parents"] as? [String])?.first == folder else { return false }
        return true
    }

    func updateFile(_ id: String, folder: String, payload: Data) async throws {
        let info = url("\(DriveClient.filesURL)/\(id)", [URLQueryItem(name: "fields", value: "parents,shared,trashed,ownedByMe")])
        let (response, bytes) = try await send(info, method: "GET")
        guard response.statusCode == 200, let file = DriveClient.object(bytes),
              DriveClient.usable(file, in: folder) else { throw DriveError.failed }
        _ = try await upload(id: id, metadata: Data(), payload: payload)
    }

    // Drive keeps a SHA-256 of what it stores: true for our bytes, no download needed. False for a copy updateFile
    // would refuse, although Drive may still serve it. Nil when only reading the file can tell.
    func holds(_ id: String, sha256 expected: String, folder: String) async throws -> Bool? {
        let file = url("\(DriveClient.filesURL)/\(id)", [URLQueryItem(name: "fields", value: "sha256Checksum,trashed,shared,ownedByMe,parents")])
        let (response, data) = try await send(file, method: "GET")
        guard response.statusCode == 200 else { return nil }
        guard let details = DriveClient.object(data), DriveClient.usable(details, in: folder) else { return false }
        guard let stored = details["sha256Checksum"] as? String, let ours = Data(base64Encoded: expected),
              stored.lowercased() == ours.map({ String(format: "%02x", $0) }).joined() else { return nil }
        return true
    }

    func digest(_ id: String) async throws -> String? {
        let file = url("\(DriveClient.filesURL)/\(id)", [URLQueryItem(name: "alt", value: "media")])
        let (response, data) = try await send(file, method: "GET")
        if response.statusCode == 404 { return nil }
        guard response.statusCode == 200 else { throw DriveError.failed }
        return Data(SHA256.hash(data: data)).base64EncodedString()
    }

    func download(_ id: String) async throws -> Data {
        let file = url("\(DriveClient.filesURL)/\(id)", [URLQueryItem(name: "alt", value: "media")])
        let (response, data) = try await send(file, method: "GET")
        guard response.statusCode == 200 else { throw DriveError.failed }
        return data
    }

    func deleteFile(_ id: String) async throws {
        let file = url("\(DriveClient.filesURL)/\(id)", [])
        let (response, _) = try await send(file, method: "DELETE")
        guard response.statusCode == 200 || response.statusCode == 204 || response.statusCode == 404 else { throw DriveError.failed }
    }

    func list() async throws -> [[String: Any]] {
        guard let folder = try await findFolder() else { return [] }
        let q = "'\(folder)' in parents and trashed=false"
        let query = url(DriveClient.filesURL, [
            URLQueryItem(name: "spaces", value: "drive"),
            URLQueryItem(name: "pageSize", value: "25"),
            URLQueryItem(name: "orderBy", value: "modifiedTime desc"),
            URLQueryItem(name: "fields", value: "files(id,name,size,modifiedTime)"),
            URLQueryItem(name: "q", value: q)
        ])
        let (response, data) = try await send(query, method: "GET")
        guard response.statusCode == 200, let json = DriveClient.object(data), let files = json["files"] as? [[String: Any]] else {
            throw DriveError.failed
        }
        return files.compactMap { file in
            guard let name = file["name"] as? String, name.hasSuffix(".enc") else { return nil }
            return [
                "id": file["id"] ?? "",
                "name": name,
                "size": file["size"] ?? "0",
                "modified": file["modifiedTime"] ?? ""
            ]
        }
    }
}
