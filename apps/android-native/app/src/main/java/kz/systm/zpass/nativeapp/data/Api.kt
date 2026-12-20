package kz.systm.zpass.nativeapp.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kz.systm.zpass.nativeapp.BuildConfig
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/** Event as shown on /o/<slug>. The server has no JSON endpoint for offers, so the page is read in Russian. */
data class Offer(
    val id: String,
    val slug: String,
    val title: String,
    val whenText: String?,
    val venue: String?,
    val description: String?,
    val priceKzt: String?,
    val priceZec: String?,
    val seatsLeft: Int?,
    val capacity: Int?,
    val soldOut: Boolean,
)

data class CreatedOrder(
    val orderId: String,
    val address: String,
    val amountKzt: Long?,
    val quoteZec: String,
    val uri: String,
    val expiresAt: Long,
)

data class OrderView(
    val id: String,
    val offerId: String,
    val status: String,
    val quoteZat: Long,
    val receivedZat: Long?,
    val expiresAt: Long,
    val txid: String?,
    val blockHeight: Long?,
    val fingerprint: String,
)

data class ChallengeView(val status: String, val offerId: String, val purpose: String, val rejectReason: String?)

data class RespondResult(val ok: Boolean, val reason: String?)

class ApiException(val code: String, message: String? = null) : IOException(message ?: code)

object Api {
    val base: String = BuildConfig.API_BASE

    private suspend fun request(method: String, path: String, body: JSONObject? = null, accept: String = "application/json"): Pair<Int, String> =
        withContext(Dispatchers.IO) {
            val c = URL(base + path).openConnection() as HttpURLConnection
            try {
                c.requestMethod = method
                c.connectTimeout = 10_000
                c.readTimeout = 15_000
                c.setRequestProperty("Accept", accept)
                c.setRequestProperty("Cookie", "zpass_locale=ru")
                c.setRequestProperty("Accept-Language", "ru")
                c.setRequestProperty("User-Agent", "ZPassAndroid/1.0")
                if (body != null) {
                    c.doOutput = true
                    c.setRequestProperty("Content-Type", "application/json")
                    c.outputStream.use { it.write(body.toString().toByteArray()) }
                }
                val code = c.responseCode
                val stream = if (code >= 400) c.errorStream else c.inputStream
                code to (stream?.bufferedReader()?.use { it.readText() } ?: "")
            } finally {
                c.disconnect()
            }
        }

    suspend fun offer(slug: String): Offer {
        val (code, html) = request("GET", "/o/" + URLEncoder.encode(slug, "UTF-8").replace("+", "%20"), accept = "text/html")
        if (code == 404) throw ApiException("not_found", "Событие не найдено")
        if (code >= 400) throw ApiException("http_$code")
        return OfferParser.parse(slug, html) ?: throw ApiException("parse", "Не удалось прочитать событие")
    }

    suspend fun createOrder(offerId: String, pubkey: String): CreatedOrder {
        val (code, text) = request("POST", "/api/orders", JSONObject().put("offerId", offerId).put("pubkey", pubkey))
        val j = runCatching { JSONObject(text) }.getOrElse { JSONObject() }
        if (code >= 400) throw ApiException(j.optString("error", "http_$code"), j.optString("message").ifBlank { null })
        return CreatedOrder(
            orderId = j.getString("orderId"),
            address = j.getString("address"),
            amountKzt = if (j.isNull("amountKzt")) null else j.optLong("amountKzt"),
            quoteZec = j.getString("quoteZec"),
            uri = j.getString("uri"),
            expiresAt = j.getLong("expiresAt"),
        )
    }

    suspend fun order(id: String): OrderView {
        val (code, text) = request("GET", "/api/orders/$id")
        if (code == 404) throw ApiException("unknown_order")
        if (code >= 400) throw ApiException("http_$code")
        val j = JSONObject(text)
        return OrderView(
            id = j.getString("id"),
            offerId = j.getString("offerId"),
            status = j.getString("status"),
            quoteZat = j.optLong("quoteZat"),
            receivedZat = if (j.isNull("receivedZat")) null else j.optLong("receivedZat"),
            expiresAt = j.optLong("expiresAt"),
            txid = j.optString("txid").takeIf { it.isNotBlank() && it != "null" },
            blockHeight = if (j.isNull("blockHeight")) null else j.optLong("blockHeight"),
            fingerprint = j.optString("fingerprint"),
        )
    }

    /** Title and date of the event a pass belongs to, read from its /p/<orderId> page (used after importing a backup). */
    suspend fun passMeta(orderId: String): Pair<String, String?>? = runCatching {
        val (code, html) = request("GET", "/p/$orderId", accept = "text/html")
        if (code >= 400) null else OfferParser.passMeta(html)
    }.getOrNull()

    suspend fun challenge(id: String): ChallengeView {
        val (code, text) = request("GET", "/api/challenges/$id")
        if (code == 404) throw ApiException("expired")
        if (code >= 400) throw ApiException("network")
        val j = JSONObject(text)
        return ChallengeView(j.getString("status"), j.getString("offerId"), j.optString("purpose", "checkin"), j.optString("rejectReason").ifBlank { null })
    }

    suspend fun respond(challengeId: String, orderId: String, pubkey: String, sig: String): RespondResult {
        val (code, text) = request(
            "POST", "/api/challenges/$challengeId/respond",
            JSONObject().put("orderId", orderId).put("pubkey", pubkey).put("sig", sig),
        )
        if (code == 429) return RespondResult(false, "rate_limited")
        val j = runCatching { JSONObject(text) }.getOrNull() ?: return RespondResult(false, "network")
        return RespondResult(j.optBoolean("ok"), j.optString("reason").ifBlank { null })
    }
}

/** Reads the server-rendered offer page. Kept tolerant: every field but id and title is optional. */
object OfferParser {
    fun h1(html: String): String? =
        Regex("<h1[^>]*>(.*?)</h1>", RegexOption.DOT_MATCHES_ALL).find(html)?.groupValues?.get(1)?.let(::clean)?.ifBlank { null }

    /** `"meta":{"offerId":…,"title":"…","when":"…"}` from the RSC payload of /p/<orderId>. */
    fun passMeta(html: String): Pair<String, String?>? {
        val m = Regex("""\\?"title\\?":\\?"(.+?)\\?",\\?"when\\?":(?:\\?"(.*?)\\?"|null)""").find(html) ?: return null
        fun un(v: String) = v.replace("\\\\\"", "\"").replace("\\\"", "\"")
        return un(m.groupValues[1]) to m.groupValues[2].ifBlank { null }?.let(::un)
    }

    private fun clean(s: String) = s.replace(Regex("<[^>]+>"), "")
        .replace("&amp;", "&").replace("&quot;", "\"").replace("&#x27;", "'").replace("&lt;", "<").replace("&gt;", ">")
        .replace("&nbsp;", " ").trim()

    fun parse(slug: String, html: String): Offer? {
        val id = Regex("offerId\\\\?\":\\\\?\"([0-9a-f]{32})").find(html)?.groupValues?.get(1) ?: return null
        val title = h1(html) ?: return null
        val body = html.substringAfter("<main", html)
        val parts = body.split(Regex("<[^>]+>")).map { clean(it) }.filter { it.isNotEmpty() }
        fun after(label: String) = parts.indexOf(label).takeIf { it >= 0 }?.let { parts.getOrNull(it + 1) }
        val whenText = after("Когда")
        val venue = after("Где")
        val price = parts.firstOrNull { Regex("^[\\d\\s\\u00a0\\u202f]+ ?₸$").matches(it) }
        val zec = parts.indices.firstOrNull { parts[it] == "≈" && parts.getOrNull(it + 1)?.matches(Regex("^\\d+(\\.\\d+)?$")) == true }
            ?.let { parts[it + 1] }
        val seats = parts.firstNotNullOfOrNull { Regex("Осталось (\\d+) из (\\d+)").find(it) }
        val soldOut = parts.any { it == "Мест нет" }
        val venueIdx = venue?.let { parts.indexOf(it) } ?: -1
        val description = if (venueIdx >= 0) parts.getOrNull(venueIdx + 1)?.takeIf { it.length > 40 && it != "≈" } else null
        return Offer(
            id = id, slug = slug, title = title, whenText = whenText, venue = venue, description = description,
            priceKzt = price, priceZec = zec,
            seatsLeft = seats?.groupValues?.get(1)?.toIntOrNull(), capacity = seats?.groupValues?.get(2)?.toIntOrNull(),
            soldOut = soldOut,
        )
    }
}
