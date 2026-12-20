// Passes on this device. The secret seed of each pass lives in the Keychain (this device only, after first unlock);
// everything else (title, order, status) is plain metadata in Application Support.
import Foundation
import Observation
import Security

struct Pass: Codable, Identifiable, Hashable {
    var orderId: String
    var offerId: String
    var offerSlug: String?
    var title: String
    var when: String?
    var venue: String?
    var pubkeyHex: String
    var createdAt: Date
    var status: OrderStatus
    var blockHeight: Int?
    // Payment request, kept while the order is open.
    var uri: String?
    var address: String?
    var quoteZec: String?
    var amountKzt: Double?
    var expiresAt: Date?

    var id: String { orderId }
    var fingerprint: String { PassProtocol.fingerprint(pubkeyHex) }
    var isPaid: Bool { status == .paid }
}

@Observable
final class PassStore {
    private(set) var passes: [Pass] = []
    private let fileURL: URL
    private let keychain: Keychain

    init(directory: URL? = nil, keychainService: String = "kz.systm.zpass.native.pass") {
        let dir = directory ?? URL.applicationSupportDirectory.appending(path: "ZPass", directoryHint: .isDirectory)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        fileURL = dir.appending(path: "passes.json")
        keychain = Keychain(service: keychainService)
        load()
    }

    /// Paid first, newest first within each group.
    var sorted: [Pass] {
        passes.sorted { a, b in
            if a.isPaid != b.isPaid { return a.isPaid }
            return a.createdAt > b.createdAt
        }
    }

    func pass(_ orderId: String) -> Pass? { passes.first { $0.orderId == orderId } }

    func passes(forOffer offerId: String) -> [Pass] {
        passes.filter { $0.offerId == offerId }.sorted { $0.createdAt < $1.createdAt }
    }

    func secret(for orderId: String) -> String? { keychain.read(orderId) }

    /// Secret first: a pass without its key is worthless, metadata without a key is just a receipt.
    func save(_ pass: Pass, secretHex: String) throws {
        try keychain.write(secretHex, for: pass.orderId)
        upsert(pass)
    }

    func upsert(_ pass: Pass) {
        if let i = passes.firstIndex(where: { $0.orderId == pass.orderId }) { passes[i] = pass } else { passes.append(pass) }
        persist()
    }

    func update(_ orderId: String, _ change: (inout Pass) -> Void) {
        guard let i = passes.firstIndex(where: { $0.orderId == orderId }) else { return }
        change(&passes[i])
        persist()
    }

    func remove(_ orderId: String) {
        passes.removeAll { $0.orderId == orderId }
        keychain.delete(orderId)
        persist()
    }

    private func load() {
        guard let data = try? Data(contentsOf: fileURL) else { return }
        passes = (try? JSONDecoder().decode([Pass].self, from: data)) ?? []
    }

    private func persist() {
        guard let data = try? JSONEncoder().encode(passes) else { return }
        try? data.write(to: fileURL, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }
}

nonisolated struct Keychain: Sendable {
    let service: String

    enum Failure: Error { case status(OSStatus) }

    func write(_ value: String, for account: String) throws {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                    kSecAttrService as String: service,
                                    kSecAttrAccount as String: account]
        SecItemDelete(query as CFDictionary)
        var add = query
        add[kSecValueData as String] = Data(value.utf8)
        add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let status = SecItemAdd(add as CFDictionary, nil)
        guard status == errSecSuccess else { throw Failure.status(status) }
    }

    func read(_ account: String) -> String? {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                    kSecAttrService as String: service,
                                    kSecAttrAccount as String: account,
                                    kSecReturnData as String: true,
                                    kSecMatchLimit as String: kSecMatchLimitOne]
        var out: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &out) == errSecSuccess, let data = out as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    func delete(_ account: String) {
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
                                    kSecAttrService as String: service,
                                    kSecAttrAccount as String: account]
        SecItemDelete(query as CFDictionary)
    }
}
