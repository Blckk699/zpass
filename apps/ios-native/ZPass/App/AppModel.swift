// App-wide state: the pass store, the API, navigation and the check-in flow.
import Foundation
import Observation
import SwiftUI

enum Route: Hashable {
    case pass(String)       // orderId
    case offer(String)      // slug
    case payment(String)    // orderId
}

enum Sheet: String, Identifiable {
    case openLink, importBackup
    var id: String { rawValue }
}

enum CheckinState: Equatable {
    case scanning
    case signing(Pass?)
    case admitted(Pass)
    case denied(reason: String, fix: String, pass: Pass?)
    case problem(title: String, body: String, pass: Pass?)
}

@Observable
final class AppModel {
    let store: PassStore
    let api = ZPassAPI()
    var path: [Route] = []
    var sheet: Sheet?
    var checkin: CheckinState?
    var toast: String?

    init(store: PassStore = PassStore()) {
        self.store = store
    }

    // MARK: Links

    func handle(url: URL) { handle(text: url.absoluteString) }

    @discardableResult
    func handle(text: String) -> Bool {
        guard let link = PassProtocol.parseLink(text) else { return false }
        sheet = nil
        switch link {
        case .offer(let slug): path = [.offer(slug)]
        case .challenge(let id): startCheckin(challengeId: id)
        case .backup(let b): Task { await importBackup(b) }
        }
        return true
    }

    // MARK: Buying

    /// Key first, then the order; the pass is stored before payment so the key can never be lost mid-purchase.
    func buy(_ offer: Offer) async throws -> Pass {
        let key = PassProtocol.generateKey()
        let order = try await api.createOrder(offerId: offer.id, pubkey: key.pubkeyHex)
        let pass = Pass(orderId: order.orderId, offerId: offer.id, offerSlug: offer.slug, title: offer.title,
                        when: offer.when, venue: offer.venue, pubkeyHex: key.pubkeyHex, createdAt: .now,
                        status: .awaiting, blockHeight: nil, uri: order.uri, address: order.address,
                        quoteZec: order.quoteZec, amountKzt: order.amountKzt,
                        expiresAt: Date(timeIntervalSince1970: order.expiresAt / 1000))
        try store.save(pass, secretHex: key.secretHex)
        return pass
    }

    /// Pulls the order status; returns the fresh pass.
    @discardableResult
    func refresh(_ orderId: String) async -> Pass? {
        guard let view = try? await api.order(orderId) else { return store.pass(orderId) }
        store.update(orderId) { p in
            p.status = view.status
            p.blockHeight = view.blockHeight
            p.expiresAt = Date(timeIntervalSince1970: view.expiresAt / 1000)
            if view.status == .paid { p.uri = nil }
        }
        return store.pass(orderId)
    }

    func refreshPending() async {
        for p in store.passes where !p.isPaid { await refresh(p.orderId) }
    }

    // MARK: Import

    func importBackup(_ b: PassProtocol.Backup) async {
        do {
            let key = try PassProtocol.key(fromSecret: b.secretHex)
            let view = try? await api.order(b.orderId)
            if let view, view.fingerprint != PassProtocol.fingerprint(key.pubkeyHex) {
                toast = "Ключ в ссылке не подходит к этому пропуску."
                return
            }
            let meta = await api.passMeta(orderId: b.orderId)
            let pass = Pass(orderId: b.orderId, offerId: b.offerId, offerSlug: nil, title: meta?.title ?? "Пропуск ZPass",
                            when: meta?.when, venue: nil,
                            pubkeyHex: key.pubkeyHex, createdAt: .now, status: view?.status ?? .awaiting,
                            blockHeight: view?.blockHeight, uri: nil, address: nil, quoteZec: nil, amountKzt: view?.amountKzt,
                            expiresAt: nil)
            try store.save(pass, secretHex: key.secretHex)
            sheet = nil
            path = [.pass(pass.orderId)]
            toast = "Пропуск восстановлен"
        } catch {
            toast = "Ссылка-бэкап повреждена."
        }
    }

    // MARK: Check-in

    func startScanning() { checkin = .scanning }

    func startCheckin(challengeId: String) {
        checkin = .signing(nil)
        Task { await respond(challengeId: challengeId) }
    }

    private func respond(challengeId: String) async {
        let started = Date.now
        let next: CheckinState
        do {
            let ch = try await api.challenge(challengeId)
            let candidates = store.passes(forOffer: ch.offerId)
            guard let pass = candidates.first(where: \.isPaid) ?? candidates.first,
                  let secret = store.secret(for: pass.orderId) else {
                next = .problem(title: "Нет пропуска на это событие",
                                body: "Пропуск живёт там, где его купили. Импортируй ссылку-бэкап и отсканируй код снова.", pass: nil)
                await finish(next, started: started)
                return
            }
            checkin = .signing(pass)
            let sig = try PassProtocol.sign(secretHex: secret, purpose: ch.purpose, challengeId: challengeId, offerId: ch.offerId)
            let r = try await api.respond(challengeId: challengeId, orderId: pass.orderId, pubkey: pass.pubkeyHex, sig: sig)
            if r.ok {
                next = .admitted(pass)
            } else {
                next = Self.state(for: r.reason ?? "", pass: pass)
            }
        } catch APIError.notFound {
            next = .problem(title: "Код не найден", body: "Эта ссылка недействительна. Отсканируй код ещё раз.", pass: nil)
        } catch let e as APIError {
            next = .problem(title: "Не удалось проверить пропуск", body: e.errorDescription ?? "", pass: nil)
        } catch {
            next = .problem(title: "Не удалось проверить пропуск", body: "Попробуй ещё раз.", pass: nil)
        }
        await finish(next, started: started)
    }

    /// "Подписываем…" stays at least 0.5 s so it reads as a step, not a flash.
    private func finish(_ state: CheckinState, started: Date) async {
        let elapsed = Date.now.timeIntervalSince(started)
        if elapsed < 0.5 { try? await Task.sleep(for: .seconds(0.5 - elapsed)) }
        withAnimation(.spring(response: 0.4, dampingFraction: 1)) { checkin = state }
    }

    static func state(for reason: String, pass: Pass) -> CheckinState {
        switch reason {
        case "already_used": .denied(reason: "По этому пропуску уже прошли.", fix: "Один пропуск — один вход.", pass: pass)
        case "wrong_event": .denied(reason: "Этот пропуск на другое событие.", fix: "Найди нужный в «Моих пропусках».", pass: pass)
        case "bad_signature": .denied(reason: "Ключ на этом устройстве не подходит к пропуску.", fix: "Импортируй ссылку-бэкап, чтобы вернуть верный ключ.", pass: pass)
        case "unknown_order": .denied(reason: "ZPass не знает этот пропуск.", fix: "Найди нужный в «Моих пропусках».", pass: pass)
        case "not_paid": .problem(title: "Пропуск ещё не оплачен", body: "Дождись подтверждения платежа, около 30 секунд, и отсканируй новый код.", pass: pass)
        case "expired": .problem(title: "Код устарел", body: "Коды на входе меняются каждые 45 секунд. Отсканируй тот, что сейчас на экране.", pass: pass)
        default: .problem(title: "Не удалось проверить пропуск", body: "Попробуй ещё раз.", pass: pass)
        }
    }
}
