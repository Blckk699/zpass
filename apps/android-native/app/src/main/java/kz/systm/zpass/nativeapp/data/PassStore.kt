package kz.systm.zpass.nativeapp.data

import android.content.Context
import android.content.SharedPreferences
import androidx.core.content.edit
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kz.systm.zpass.nativeapp.crypto.PassCrypto
import org.json.JSONArray
import org.json.JSONObject

/** A pass on this device. `secretHex` never leaves the device except inside the user's own backup link. */
data class StoredPass(
    val orderId: String,
    val offerId: String,
    val offerTitle: String,
    val whenText: String?,
    val venue: String?,
    val secretHex: String,
    val pubkeyHex: String,
    val createdAt: Long,
    val status: String = "awaiting",
    val quoteZec: String? = null,
    val amountKzt: Long? = null,
    val uri: String? = null,
    val address: String? = null,
    val expiresAt: Long? = null,
    val checkedInAt: Long? = null,
) {
    val fingerprint: String get() = PassCrypto.fingerprint(pubkeyHex)
    val paid: Boolean get() = status == "paid"

    fun toJson(): JSONObject = JSONObject()
        .put("orderId", orderId).put("offerId", offerId).put("offerTitle", offerTitle)
        .put("whenText", whenText).put("venue", venue)
        .put("secretHex", secretHex).put("pubkeyHex", pubkeyHex).put("createdAt", createdAt)
        .put("status", status).put("quoteZec", quoteZec).put("amountKzt", amountKzt)
        .put("uri", uri).put("address", address).put("expiresAt", expiresAt).put("checkedInAt", checkedInAt)

    companion object {
        private fun JSONObject.str(k: String) = if (isNull(k)) null else optString(k)
        private fun JSONObject.lng(k: String) = if (isNull(k) || !has(k)) null else optLong(k)
        fun fromJson(j: JSONObject) = StoredPass(
            orderId = j.getString("orderId"), offerId = j.getString("offerId"), offerTitle = j.optString("offerTitle", "Пропуск"),
            whenText = j.str("whenText"), venue = j.str("venue"),
            secretHex = j.getString("secretHex"), pubkeyHex = j.getString("pubkeyHex"), createdAt = j.optLong("createdAt"),
            status = j.optString("status", "awaiting"), quoteZec = j.str("quoteZec"), amountKzt = j.lng("amountKzt"),
            uri = j.str("uri"), address = j.str("address"), expiresAt = j.lng("expiresAt"), checkedInAt = j.lng("checkedInAt"),
        )
    }
}

/**
 * Passes live in EncryptedSharedPreferences: values are AES-256-GCM encrypted with a key held in the
 * Android Keystore (hardware-backed where available), so the pass secrets are unreadable outside this app.
 */
@Suppress("DEPRECATION")
class PassStore private constructor(context: Context) {
    private val prefs: SharedPreferences = run {
        val key = MasterKey.Builder(context).setKeyScheme(MasterKey.KeyScheme.AES256_GCM).build()
        EncryptedSharedPreferences.create(
            context, "zpass_passes", key,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
        )
    }

    private val _passes = MutableStateFlow(load())
    val passes: StateFlow<List<StoredPass>> = _passes

    private fun load(): List<StoredPass> = runCatching {
        val arr = JSONArray(prefs.getString(KEY, "[]"))
        (0 until arr.length()).map { StoredPass.fromJson(arr.getJSONObject(it)) }
    }.getOrDefault(emptyList()).sortedByDescending { it.createdAt }

    @Synchronized
    private fun write(list: List<StoredPass>) {
        val arr = JSONArray().apply { list.forEach { put(it.toJson()) } }
        prefs.edit { putString(KEY, arr.toString()) }
        _passes.value = list.sortedByDescending { it.createdAt }
    }

    fun get(orderId: String): StoredPass? = _passes.value.firstOrNull { it.orderId == orderId }

    @Synchronized
    fun save(pass: StoredPass) = write(_passes.value.filterNot { it.orderId == pass.orderId } + pass)

    @Synchronized
    fun update(orderId: String, f: (StoredPass) -> StoredPass) {
        val cur = get(orderId) ?: return
        val next = f(cur)
        if (next != cur) save(next)
    }

    @Synchronized
    fun delete(orderId: String) = write(_passes.value.filterNot { it.orderId == orderId })

    companion object {
        private const val KEY = "passes_v1"
        @Volatile private var instance: PassStore? = null
        fun get(context: Context): PassStore = instance ?: synchronized(this) {
            instance ?: PassStore(context.applicationContext).also { instance = it }
        }
    }
}
