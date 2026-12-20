package kz.systm.zpass.nativeapp

import kz.systm.zpass.nativeapp.crypto.PassCrypto
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** Expected values were produced by the web code (src/lib/crypto.ts, src/lib/protocol.ts) via `npx tsx`. */
class PassCryptoTest {
    private val seed = "9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60"
    private val pub = "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a"
    private val offer = "87ad2abebc355be0c986b2c2ea1deeac"

    @Test fun pubkeyMatchesWeb() = assertEquals(pub, PassCrypto.pubkeyFromSecret(seed))

    @Test fun signatureMatchesWeb() = assertEquals(
        "b8eb5bc4336bb046690d760992aedf6402019859fb6044ac08cceb67ab57f1837aab66792492f7f2a9070ad94cf6f7257e7e0359d87a7ad674a1e469241f4703",
        PassCrypto.signChallenge(seed, "checkin", "ch_test_123", offer),
    )

    @Test fun fingerprintMatchesWeb() = assertEquals("21fe31dfa154a261", PassCrypto.fingerprint(pub))

    @Test fun verifyRoundTrip() {
        val k = PassCrypto.generate()
        val sig = PassCrypto.signChallenge(k.secretHex, "checkin", "abc", offer)
        assertTrue(PassCrypto.verify(k.pubkeyHex, sig, "checkin", "abc", offer))
    }

    @Test fun backupLinkRoundTrip() {
        val order = "0123456789abcdef0123456789abcdef"
        val link = PassCrypto.backupLink("https://zpass.systm.kz", order, offer, seed)
        val b = PassCrypto.parseBackupLink(link)
        assertNotNull(b)
        assertEquals(seed, b!!.secretHex)
        assertEquals(offer, b.offerId)
        assertEquals(order, b.orderId)
        assertNull(PassCrypto.parseBackupLink("https://zpass.systm.kz/p/$order#k=abc&o=x"))
    }
}
