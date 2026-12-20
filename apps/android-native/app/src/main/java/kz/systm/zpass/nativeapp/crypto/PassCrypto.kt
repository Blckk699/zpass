package kz.systm.zpass.nativeapp.crypto

import org.bouncycastle.crypto.params.Ed25519PrivateKeyParameters
import org.bouncycastle.crypto.params.Ed25519PublicKeyParameters
import org.bouncycastle.crypto.signers.Ed25519Signer
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64

/**
 * Mirror of src/lib/crypto.ts + src/lib/protocol.ts (web): a pass is an Ed25519 key whose 32-byte seed is the secret.
 * The same seed gives the same pubkey and signatures as @noble/ed25519 (RFC 8032), checked in PassCryptoTest.
 */
object PassCrypto {
    const val MEMO_PREFIX = "ZPASS1:"

    data class PassKey(val secretHex: String, val pubkeyHex: String)

    fun generate(): PassKey {
        val seed = ByteArray(32).also { SecureRandom().nextBytes(it) }
        val hex = seed.toHex()
        seed.fill(0)
        return PassKey(hex, pubkeyFromSecret(hex))
    }

    fun pubkeyFromSecret(secretHex: String): String =
        Ed25519PrivateKeyParameters(secretHex.hexToBytes(), 0).generatePublicKey().encoded.toHex()

    /** `ZPASS1|<purpose>|<challengeId>|<offerId>` as UTF-8 (protocol.ts challengeMessage). */
    fun challengeMessage(purpose: String, challengeId: String, offerId: String): ByteArray =
        "ZPASS1|$purpose|$challengeId|$offerId".toByteArray(Charsets.UTF_8)

    fun signChallenge(secretHex: String, purpose: String, challengeId: String, offerId: String): String {
        val signer = Ed25519Signer()
        signer.init(true, Ed25519PrivateKeyParameters(secretHex.hexToBytes(), 0))
        val msg = challengeMessage(purpose, challengeId, offerId)
        signer.update(msg, 0, msg.size)
        return signer.generateSignature().toHex()
    }

    fun verify(pubkeyHex: String, sigHex: String, purpose: String, challengeId: String, offerId: String): Boolean = try {
        val v = Ed25519Signer()
        v.init(false, Ed25519PublicKeyParameters(pubkeyHex.hexToBytes(), 0))
        val msg = challengeMessage(purpose, challengeId, offerId)
        v.update(msg, 0, msg.size)
        v.verifySignature(sigHex.hexToBytes())
    } catch (_: Exception) {
        false
    }

    /** Public pass number: first 8 bytes of SHA-256(pubkey), hex (16 chars, shown as 4×4). */
    fun fingerprint(pubkeyHex: String): String =
        MessageDigest.getInstance("SHA-256").digest(pubkeyHex.hexToBytes()).copyOf(8).toHex()

    fun memo(pubkeyHex: String) = MEMO_PREFIX + pubkeyHex.lowercase()

    fun groups(fp: String): List<String> = fp.chunked(4)

    fun base64UrlEncode(b: ByteArray): String = Base64.getUrlEncoder().withoutPadding().encodeToString(b)
    fun base64UrlDecode(s: String): ByteArray {
        require(Regex("^[A-Za-z0-9_-]*$").matches(s)) { "invalid base64url" }
        return Base64.getUrlDecoder().decode(s)
    }

    /** Backup link format of src/lib/pass-backup.ts: `<origin>/p/<orderId>#k=<b64url(secret)>&o=<offerId>`. */
    fun backupLink(origin: String, orderId: String, offerId: String, secretHex: String): String =
        "${origin.trimEnd('/')}/p/$orderId#k=${base64UrlEncode(secretHex.hexToBytes())}&o=$offerId"

    data class Backup(val orderId: String, val offerId: String, val secretHex: String)

    fun parseBackupLink(text: String): Backup? {
        val m = Regex("/p/([0-9a-fA-F]{32})/?#(.*)$").find(text.trim()) ?: return null
        val params = m.groupValues[2].split('&').mapNotNull {
            val i = it.indexOf('='); if (i < 0) null else it.substring(0, i) to java.net.URLDecoder.decode(it.substring(i + 1), "UTF-8")
        }.toMap()
        val k = params["k"] ?: return null
        val o = params["o"] ?: return null
        val bytes = try { base64UrlDecode(k) } catch (_: Exception) { return null }
        if (bytes.size != 32) return null
        return Backup(m.groupValues[1].lowercase(), o, bytes.toHex())
    }
}

fun ByteArray.toHex(): String = joinToString("") { "%02x".format(it) }
fun String.hexToBytes(): ByteArray {
    require(length % 2 == 0 && all { it in '0'..'9' || it in 'a'..'f' || it in 'A'..'F' }) { "bad hex" }
    return ByteArray(length / 2) { substring(it * 2, it * 2 + 2).toInt(16).toByte() }
}
