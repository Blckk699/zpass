// ZPass wire formats, mirrored from src/lib/protocol.ts, src/lib/crypto.ts and src/lib/pass-backup.ts.
// A pass is an Ed25519 key: the 32-byte seed (noble's "secret key") stays on the device, the public key goes into
// the payment memo `ZPASS1:<hex>`, and the door check signs `ZPASS1|<purpose>|<challengeId>|<offerId>`.
import CryptoKit
import Foundation

nonisolated enum PassProtocol {
    static let origin = URL(string: "https://zpass.systm.kz")!

    enum Purpose: String, Codable, Sendable {
        case checkin, access
    }

    struct Key: Sendable, Equatable {
        let secretHex: String
        let pubkeyHex: String
    }

    enum Failure: Error, Equatable {
        case badSecret
    }

    static func generateKey() -> Key {
        let sk = Curve25519.Signing.PrivateKey()
        return Key(secretHex: sk.rawRepresentation.hex, pubkeyHex: sk.publicKey.rawRepresentation.hex)
    }

    static func key(fromSecret secretHex: String) throws(Failure) -> Key {
        guard let seed = Data(hex: secretHex), seed.count == 32,
              let sk = try? Curve25519.Signing.PrivateKey(rawRepresentation: seed)
        else { throw .badSecret }
        return Key(secretHex: seed.hex, pubkeyHex: sk.publicKey.rawRepresentation.hex)
    }

    /// Domain-separated message the buyer signs to answer a challenge.
    static func challengeMessage(_ purpose: Purpose, challengeId: String, offerId: String) -> Data {
        Data("ZPASS1|\(purpose.rawValue)|\(challengeId)|\(offerId)".utf8)
    }

    /// CryptoKit may randomise Ed25519 signatures (unlike noble), but any valid signature over the same message
    /// and key verifies on the server, which is all the protocol needs.
    static func sign(secretHex: String, purpose: Purpose, challengeId: String, offerId: String) throws -> String {
        guard let seed = Data(hex: secretHex) else { throw Failure.badSecret }
        let sk = try Curve25519.Signing.PrivateKey(rawRepresentation: seed)
        return try sk.signature(for: challengeMessage(purpose, challengeId: challengeId, offerId: offerId)).hex
    }

    static func verify(pubkeyHex: String, sigHex: String, purpose: Purpose, challengeId: String, offerId: String) -> Bool {
        guard let pk = Data(hex: pubkeyHex), let sig = Data(hex: sigHex),
              let key = try? Curve25519.Signing.PublicKey(rawRepresentation: pk) else { return false }
        return key.isValidSignature(sig, for: challengeMessage(purpose, challengeId: challengeId, offerId: offerId))
    }

    /// Public short id: first 8 bytes of SHA-256(pubkey), hex.
    static func fingerprint(_ pubkeyHex: String) -> String {
        guard let pk = Data(hex: pubkeyHex) else { return "" }
        return Data(SHA256.hash(data: pk).prefix(8)).hex
    }

    /// "56475aa75463474c" → ["5647","5aa7","5463","474c"].
    static func groups(_ fingerprint: String) -> [String] {
        let hex = Array(fingerprint.lowercased().filter(\.isHexDigit))
        return stride(from: 0, to: hex.count, by: 4).map { String(hex[$0..<min($0 + 4, hex.count)]) }
    }

    // MARK: Backup link — `/p/<orderId>#k=<base64url(seed)>&o=<offerId>`

    struct Backup: Equatable, Sendable {
        let orderId: String
        let offerId: String
        let secretHex: String
    }

    static func backupLink(_ b: Backup) -> String {
        let k = Data(hex: b.secretHex)!.base64URL
        let id = b.orderId.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? b.orderId
        let o = b.offerId.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? b.offerId
        return "\(origin.absoluteString)/p/\(id)#k=\(k)&o=\(o)"
    }

    static func parseBackup(_ text: String) -> Backup? {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let comps = URLComponents(string: trimmed), let fragment = comps.fragment else { return nil }
        let parts = comps.path.split(separator: "/").map(String.init)
        // https://host/p/<id> → ["p", id]; zpass://p/<id> → host "p", path ["<id>"]
        let orderId: String?
        if let i = parts.firstIndex(of: "p"), i + 1 < parts.count { orderId = parts[i + 1] }
        else if comps.host == "p", let first = parts.first { orderId = first }
        else { orderId = nil }
        guard let orderId = orderId?.removingPercentEncoding, !orderId.isEmpty else { return nil }
        var params: [String: String] = [:]
        for kv in fragment.split(separator: "&") {
            let pair = kv.split(separator: "=", maxSplits: 1).map(String.init)
            if pair.count == 2 { params[pair[0]] = pair[1].removingPercentEncoding ?? pair[1] }
        }
        guard let k = params["k"], let o = params["o"], !o.isEmpty,
              let seed = Data(base64URL: k), seed.count == 32 else { return nil }
        return Backup(orderId: orderId, offerId: o, secretHex: seed.hex)
    }

    // MARK: Links the app understands

    enum Link: Equatable, Sendable {
        case offer(slug: String)
        case challenge(id: String)
        case backup(Backup)
    }

    /// `https://zpass.systm.kz/o/<slug>`, `zpass://o/<slug>`, `/c/<id>`, backup links; a bare slug counts as an offer.
    static func parseLink(_ text: String) -> Link? {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if let b = parseBackup(trimmed) { return .backup(b) }
        if let comps = URLComponents(string: trimmed), comps.scheme != nil {
            var parts = comps.path.split(separator: "/").map(String.init)
            if comps.scheme == "zpass", let host = comps.host { parts.insert(host, at: 0) }
            for (i, p) in parts.enumerated() where i + 1 < parts.count {
                let value = parts[i + 1].removingPercentEncoding ?? parts[i + 1]
                if p == "o" { return .offer(slug: value) }
                if p == "c" { return .challenge(id: value) }
            }
            return nil
        }
        let slug = trimmed.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        if !slug.isEmpty, slug.range(of: #"^[\p{L}\p{N}_-]+$"#, options: .regularExpression) != nil {
            return .offer(slug: slug)
        }
        return nil
    }
}

// MARK: - Hex & base64url

nonisolated extension Data {
    var hex: String { map { String(format: "%02x", $0) }.joined() }

    init?(hex: String) {
        let chars = Array(hex.lowercased())
        guard chars.count.isMultiple(of: 2) else { return nil }
        var out = Data(capacity: chars.count / 2)
        var i = 0
        while i < chars.count {
            guard let b = UInt8(String(chars[i...i + 1]), radix: 16) else { return nil }
            out.append(b)
            i += 2
        }
        self = out
    }

    var base64URL: String {
        base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }

    init?(base64URL s: String) {
        guard s.range(of: "^[A-Za-z0-9_-]*$", options: .regularExpression) != nil else { return nil }
        var b64 = s.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        b64 += String(repeating: "=", count: (4 - b64.count % 4) % 4)
        self.init(base64Encoded: b64)
    }
}
