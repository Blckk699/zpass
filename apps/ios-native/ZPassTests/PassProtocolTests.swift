// Cross-checks against the web implementation. Expected values come from src/lib/crypto.ts, protocol.ts and
// pass-backup.ts (noble ed25519), computed with `npx tsx` for the seed 00 01 02 … 1f.
import Testing
@testable import ZPass

struct PassProtocolTests {
    let seed = "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f"
    let pubkey = "03a107bff3ce10be1d70dd18e74bc09967e4d6309ba50d5f1ddc8664125531b8"
    let nobleSig = "483263347042ae35544d0426bb2ba1da8c86a8366412799cd0e8d8123f795d5069f4910e1ff9c80b3971cc09e7a0d3feec4ed2d6b252be270e9c91b875578d0d"
    let challengeId = "ch_test123"
    let offerId = "87ad2abebc355be0c986b2c2ea1deeac"

    @Test func `public key from the seed matches noble`() throws {
        #expect(try PassProtocol.key(fromSecret: seed).pubkeyHex == pubkey)
    }

    @Test func `fingerprint matches the web`() {
        #expect(PassProtocol.fingerprint(pubkey) == "56475aa75463474c")
        #expect(PassProtocol.groups("56475aa75463474c") == ["5647", "5aa7", "5463", "474c"])
    }

    @Test func `challenge message bytes`() {
        #expect(String(decoding: PassProtocol.challengeMessage(.checkin, challengeId: "c1", offerId: "o1"), as: UTF8.self)
                == "ZPASS1|checkin|c1|o1")
    }

    @Test func `noble signature verifies with CryptoKit`() {
        #expect(PassProtocol.verify(pubkeyHex: pubkey, sigHex: nobleSig, purpose: .checkin, challengeId: challengeId, offerId: offerId))
        #expect(!PassProtocol.verify(pubkeyHex: pubkey, sigHex: nobleSig, purpose: .access, challengeId: challengeId, offerId: offerId))
    }

    @Test func `our signature verifies like the server would`() throws {
        let sig = try PassProtocol.sign(secretHex: seed, purpose: .checkin, challengeId: challengeId, offerId: offerId)
        #expect(sig.count == 128)
        #expect(PassProtocol.verify(pubkeyHex: pubkey, sigHex: sig, purpose: .checkin, challengeId: challengeId, offerId: offerId))
    }

    @Test func `generated keys round-trip`() throws {
        let k = PassProtocol.generateKey()
        #expect(k.secretHex.count == 64 && k.pubkeyHex.count == 64)
        #expect(try PassProtocol.key(fromSecret: k.secretHex) == k)
    }

    @Test func `backup link matches the web format`() {
        let b = PassProtocol.Backup(orderId: "ord1", offerId: "off1", secretHex: seed)
        let link = PassProtocol.backupLink(b)
        #expect(link == "https://zpass.systm.kz/p/ord1#k=AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8&o=off1")
        #expect(PassProtocol.parseBackup(link) == b)
    }

    @Test func `bad backup links are rejected`() {
        #expect(PassProtocol.parseBackup("https://zpass.systm.kz/p/ord1#k=AAEC&o=off1") == nil)
        #expect(PassProtocol.parseBackup("https://zpass.systm.kz/p/ord1") == nil)
        #expect(PassProtocol.parseBackup("https://zpass.systm.kz/p/ord1#k=AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8") == nil)
    }

    @Test(arguments: [
        ("https://zpass.systm.kz/o/demo-meetup", PassProtocol.Link.offer(slug: "demo-meetup")),
        ("zpass://o/demo-meetup", .offer(slug: "demo-meetup")),
        ("demo-meetup", .offer(slug: "demo-meetup")),
        ("https://zpass.systm.kz/c/abc123", .challenge(id: "abc123")),
        ("zpass://c/abc123", .challenge(id: "abc123")),
    ])
    func `links are parsed`(input: String, expected: PassProtocol.Link) {
        #expect(PassProtocol.parseLink(input) == expected)
    }

    @Test func `offer page is parsed`() throws {
        let html = """
        <title>Zcash Almaty Meetup · ZPass</title><span class="zp-tag">Событие</span>\
        <dl class="zp-kv"><div class="contents"><dt>Когда</dt><dd>Воскресенье, 27 декабря, 19:00</dd></div>\
        <div class="contents"><dt>Где</dt><dd>SmArt.Point, Almaty</dd></div></dl>\
        <span class="zp-price__zec"><i>≈</i> <!-- -->0.0158<!-- --> <small>ZEC</small></span><span class="zp-price__kzt">5 000 ₸</span>\
        <p class="text-body text-text-muted">Осталось 42 из 50</p>\
        {\\"offerId\\":\\"87ad2abebc355be0c986b2c2ea1deeac\\",\\"label\\":\\"Купить\\"}
        """
        let o = try #require(OfferPage.parse(html: html, slug: "demo-meetup"))
        #expect(o.id == "87ad2abebc355be0c986b2c2ea1deeac")
        #expect(o.title == "Zcash Almaty Meetup")
        #expect(o.when == "Воскресенье, 27 декабря, 19:00")
        #expect(o.venue == "SmArt.Point, Almaty")
        #expect(o.priceKzt == "5 000 ₸")
        #expect(o.priceZec == "0.0158")
        #expect(o.seats == "Осталось 42 из 50")
    }

    @Test func `pass meta is read from the pass page`() throws {
        let html = #"x\"order\":\"o1\",\"meta\":{\"offerId\":\"87ad\",\"type\":\"event\",\"title\":\"Zcash Almaty Meetup\",\"when\":\"27 декабря, 19:00\"}y"#
        let meta = try #require(OfferPage.passMeta(html))
        #expect(meta.title == "Zcash Almaty Meetup")
        #expect(meta.when == "27 декабря, 19:00")
    }

    /// The page also carries the whole i18n payload, which contains «Мест нет» / «Все места оплачены» even when
    /// seats are left. Sold out is decided by the seat counter only.
    @Test(arguments: [
        ("Осталось 42 из 50", false),
        ("Осталось 1 из 50", false),
        ("Осталось 0 из 50", true),
    ])
    func `sold out follows the seat counter, not i18n strings`(counter: String, soldOut: Bool) throws {
        let html = """
        <title>Zcash Almaty Meetup · ZPass</title>\
        <p class="text-body text-text-muted">\(counter)</p>\
        {\\"offerId\\":\\"87ad\\"} {\\"soldOut\\":\\"Мест нет\\",\\"soldOutHint\\":\\"Все места оплачены.\\"}
        """
        let o = try #require(OfferPage.parse(html: html, slug: "demo-meetup"))
        #expect(o.seats == counter)
        #expect(o.soldOut == soldOut)
    }
}
