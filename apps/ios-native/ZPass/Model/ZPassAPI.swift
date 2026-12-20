// HTTP client for https://zpass.systm.kz. JSON routes: src/app/api/orders/**, src/app/api/challenges/**.
// Offers have no JSON route, so the offer card is read from the server-rendered /o/<slug> page (Russian locale).
import Foundation

nonisolated struct Offer: Sendable, Equatable {
    let id: String
    let slug: String
    let title: String
    let kind: String          // "Событие", "Курс", …
    let organizer: String?
    let when: String?
    let venue: String?
    let about: String?
    let priceKzt: String?     // "5 000 ₸"
    let priceZec: String?     // "0.0158"
    let seats: String?        // "Осталось 42 из 50"
    let soldOut: Bool
}

nonisolated struct CreatedOrder: Decodable, Sendable {
    let orderId: String
    let address: String
    let amountKzt: Double
    let quoteZat: Int64
    let quoteZec: String
    let uri: String
    let expiresAt: Double
}

nonisolated enum OrderStatus: String, Codable, Sendable {
    case awaiting, seen, paid, underpaid
}

nonisolated struct OrderView: Decodable, Sendable {
    let id: String
    let offerId: String
    let status: OrderStatus
    let amountKzt: Double?
    let quoteZat: Int64
    let receivedZat: Int64?
    let expiresAt: Double
    let txid: String?
    let blockHeight: Int?
    let fingerprint: String
}

nonisolated struct ChallengeView: Decodable, Sendable {
    let status: String
    let purpose: PassProtocol.Purpose
    let offerId: String
    let expiresAt: Double?
}

nonisolated struct RespondResult: Decodable, Sendable {
    let ok: Bool
    let reason: String?
}

nonisolated enum APIError: Error, LocalizedError {
    case notFound
    case server(String)
    case rateLimited
    case transport

    var errorDescription: String? {
        switch self {
        case .notFound: "Не найдено. Проверь ссылку."
        case .server(let code): APIError.messages[code] ?? "Сервер ответил ошибкой (\(code))."
        case .rateLimited: "Слишком много попыток. Подожди минуту и попробуй снова."
        case .transport: "Нет связи с сервером. Проверь интернет и попробуй снова."
        }
    }

    static let messages: [String: String] = [
        "sold_out": "Все места проданы.",
        "unknown_offer": "Предложение не найдено.",
        "rate_unavailable": "Курс ZEC сейчас недоступен. Попробуй через минуту.",
        "bad_pubkey": "Не удалось создать ключ пропуска.",
    ]
}

nonisolated struct ZPassAPI: Sendable {
    var base = PassProtocol.origin
    private let session: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.httpCookieStorage = nil
        c.timeoutIntervalForRequest = 20
        return URLSession(configuration: c)
    }()

    private static let decoder = JSONDecoder()

    func offer(slug: String) async throws -> Offer {
        let path = slug.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? slug
        var req = URLRequest(url: URL(string: "\(base.absoluteString)/o/\(path)")!)
        req.setValue("zpass_locale=ru", forHTTPHeaderField: "Cookie")
        req.setValue("ru", forHTTPHeaderField: "Accept-Language")
        let (data, resp) = try await load(req)
        if (resp as? HTTPURLResponse)?.statusCode == 404 { throw APIError.notFound }
        guard let html = String(data: data, encoding: .utf8),
              let offer = OfferPage.parse(html: html, slug: slug) else { throw APIError.notFound }
        return offer
    }

    func createOrder(offerId: String, pubkey: String) async throws -> CreatedOrder {
        var req = URLRequest(url: base.appending(path: "api/orders"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONSerialization.data(withJSONObject: ["offerId": offerId, "pubkey": pubkey])
        return try await json(req)
    }

    func order(_ id: String) async throws -> OrderView {
        try await json(URLRequest(url: base.appending(path: "api/orders/\(id)")))
    }

    func challenge(_ id: String) async throws -> ChallengeView {
        try await json(URLRequest(url: base.appending(path: "api/challenges/\(id)")))
    }

    func respond(challengeId: String, orderId: String, pubkey: String, sig: String) async throws -> RespondResult {
        var req = URLRequest(url: base.appending(path: "api/challenges/\(challengeId)/respond"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONSerialization.data(withJSONObject: ["orderId": orderId, "pubkey": pubkey, "sig": sig])
        let (data, resp) = try await load(req)
        let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
        if code == 429 { throw APIError.rateLimited }
        if let r = try? Self.decoder.decode(RespondResult.self, from: data) { return r }
        throw APIError.server("\(code)")
    }

    /// What a pass opens (title, "27 декабря, 19:00"), from the public /p/<orderId> page. No secret is sent:
    /// the key lives in the URL fragment, which never leaves the device.
    func passMeta(orderId: String) async -> (title: String, when: String?)? {
        var req = URLRequest(url: base.appending(path: "p/\(orderId)"))
        req.setValue("zpass_locale=ru", forHTTPHeaderField: "Cookie")
        guard let (data, _) = try? await load(req), let html = String(data: data, encoding: .utf8) else { return nil }
        return OfferPage.passMeta(html)
    }

    private func load(_ req: URLRequest) async throws -> (Data, URLResponse) {
        do { return try await session.data(for: req) } catch { throw APIError.transport }
    }

    private func json<T: Decodable>(_ req: URLRequest) async throws -> T {
        let (data, resp) = try await load(req)
        let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
        if code == 404 { throw APIError.notFound }
        if code == 429 { throw APIError.rateLimited }
        guard (200..<300).contains(code) else {
            let err = (try? JSONSerialization.jsonObject(with: data) as? [String: Any])?["error"] as? String
            throw APIError.server(err ?? "\(code)")
        }
        do { return try Self.decoder.decode(T.self, from: data) } catch { throw APIError.server("decode") }
    }
}

/// Reads the offer from the server-rendered page. Kept tolerant: any missing field is just not shown.
nonisolated enum OfferPage {
    static func parse(html: String, slug: String) -> Offer? {
        guard let id = first(#"offerId\\?"\s*:\s*\\?"([0-9a-zA-Z_-]+)"#, in: html), let title = title(html) else { return nil }
        var facts: [String: String] = [:]
        for m in all(#"<dt>(.*?)</dt><dd>(.*?)</dd>"#, in: html) where m.count == 2 {
            facts[clean(m[0])] = clean(m[1])
        }
        let seats = all(#"text-muted">((?:Осталось|Мест|Продано|Все места)[^<]*)<"#, in: html).first?.first.map(clean)
        // Sold out = the seat counter says 0 left. (Strings like «Мест нет» also live in the page's i18n payload.)
        let left = seats.flatMap { first(#"(\d+)"#, in: $0) }.flatMap(Int.init)
        let soldOut = left == 0
        return Offer(
            id: id, slug: slug, title: title,
            kind: first(#"zp-tag">([^<]+)<"#, in: html).map(clean) ?? "Событие",
            organizer: first(#"</h1>\s*<[^>]*>\s*<span[^>]*text-muted">([^<]+)<"#, in: html).map(clean),
            when: facts["Когда"] ?? facts["Действует"],
            venue: facts["Где"],
            about: first(#"zp-prose"><p[^>]*>(.*?)</p>"#, in: html).map(clean),
            priceKzt: first(#"zp-price__kzt">([^<]+)<"#, in: html).map { clean($0).replacingOccurrences(of: "\u{202F}", with: "\u{00A0}") },
            priceZec: first(#"zp-price__zec"><i>≈</i>\s*(?:<!-- -->)?([0-9.]+)"#, in: html),
            seats: seats,
            soldOut: soldOut
        )
    }

    /// `\"meta\":{…\"title\":\"…\",\"when\":\"…\"}` in the RSC payload of /p/<orderId>.
    static func passMeta(_ html: String) -> (title: String, when: String?)? {
        guard let meta = first(#"\\"meta\\":\{([^}]*)\}"#, in: html),
              let title = first(#"\\"title\\":\\"((?:[^"\\]|\\\\.)*)\\""#, in: meta) else { return nil }
        let when = first(#"\\"when\\":\\"((?:[^"\\]|\\\\.)*)\\""#, in: meta)
        return (title, when)
    }

    static func title(_ html: String) -> String? {
        guard let t = first(#"<title>(.*?)</title>"#, in: html) else { return nil }
        let name = clean(t).replacingOccurrences(of: " · ZPass", with: "")
        return name.isEmpty || name.hasPrefix("ZPass") ? nil : name
    }

    private static func clean(_ s: String) -> String {
        var out = s.replacingOccurrences(of: "<!-- -->", with: "")
            .replacingOccurrences(of: #"<[^>]+>"#, with: "", options: .regularExpression)
        for (k, v) in ["&amp;": "&", "&quot;": "\"", "&#x27;": "'", "&lt;": "<", "&gt;": ">", "&nbsp;": " "] {
            out = out.replacingOccurrences(of: k, with: v)
        }
        return out.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    private static func first(_ pattern: String, in s: String) -> String? {
        all(pattern, in: s).first?.first
    }

    private static func all(_ pattern: String, in s: String) -> [[String]] {
        guard let re = try? NSRegularExpression(pattern: pattern, options: [.dotMatchesLineSeparators]) else { return [] }
        let ns = s as NSString
        return re.matches(in: s, range: NSRange(location: 0, length: ns.length)).map { m in
            (1..<m.numberOfRanges).compactMap { i in
                let r = m.range(at: i)
                return r.location == NSNotFound ? nil : ns.substring(with: r)
            }
        }
    }
}
