package kz.systm.zpass.nativeapp.ui.screens

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.ConfirmationNumber
import androidx.compose.material.icons.rounded.Place
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import kz.systm.zpass.nativeapp.crypto.PassCrypto
import kz.systm.zpass.nativeapp.data.Api
import kz.systm.zpass.nativeapp.data.ApiException
import kz.systm.zpass.nativeapp.data.Offer
import kz.systm.zpass.nativeapp.data.PassStore
import kz.systm.zpass.nativeapp.data.StoredPass
import kz.systm.zpass.nativeapp.ui.components.TopBar
import kz.systm.zpass.nativeapp.ui.components.ZButton
import kz.systm.zpass.nativeapp.ui.components.glass
import kz.systm.zpass.nativeapp.ui.fx.Haptics
import kz.systm.zpass.nativeapp.ui.fx.MeshBackground
import kz.systm.zpass.nativeapp.ui.theme.Brand
import kz.systm.zpass.nativeapp.ui.theme.LocalZColors

private sealed interface OfferState {
    data object Loading : OfferState
    data class Ready(val offer: Offer) : OfferState
    data class Failed(val message: String) : OfferState
}

@Composable
fun OfferScreen(slug: String, onBack: () -> Unit, onOrdered: (String) -> Unit) {
    val z = LocalZColors.current
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var state by remember { mutableStateOf<OfferState>(OfferState.Loading) }
    var reload by remember { mutableIntStateOf(0) }
    var buying by remember { mutableStateOf(false) }
    var buyError by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(slug, reload) {
        state = OfferState.Loading
        state = try { OfferState.Ready(Api.offer(slug)) } catch (e: ApiException) {
            OfferState.Failed(if (e.code == "not_found") "Такого события нет. Проверь ссылку." else "Не получилось загрузить событие.")
        } catch (e: Exception) { OfferState.Failed("Нет связи с сервером. Проверь интернет.") }
    }

    fun buy(offer: Offer) {
        buying = true; buyError = null
        Haptics.tick(ctx)
        scope.launch {
            try {
                val key = PassCrypto.generate()
                val o = Api.createOrder(offer.id, key.pubkeyHex)
                PassStore.get(ctx).save(
                    StoredPass(
                        orderId = o.orderId, offerId = offer.id, offerTitle = offer.title, whenText = offer.whenText, venue = offer.venue,
                        secretHex = key.secretHex, pubkeyHex = key.pubkeyHex, createdAt = System.currentTimeMillis(),
                        quoteZec = o.quoteZec, amountKzt = o.amountKzt, uri = o.uri, address = o.address, expiresAt = o.expiresAt,
                    ),
                )
                onOrdered(o.orderId)
            } catch (e: ApiException) {
                buyError = when (e.code) { "sold_out" -> "Места закончились."; else -> e.message ?: "Не удалось создать заказ." }
            } catch (_: Exception) {
                buyError = "Нет связи с сервером."
            } finally { buying = false }
        }
    }

    Box(Modifier.fillMaxSize()) {
        MeshBackground()
        AnimatedContent(state, transitionSpec = { fadeIn() togetherWith fadeOut() }, label = "offer", contentKey = { it::class }) { s ->
            when (s) {
                OfferState.Loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator(color = Brand.YellowDeep, strokeCap = StrokeCap.Round) }
                is OfferState.Failed -> Column(Modifier.fillMaxSize().padding(28.dp), verticalArrangement = Arrangement.Center) {
                    Text("Упс", style = MaterialTheme.typography.displayMedium, color = z.ink)
                    Text(s.message, style = MaterialTheme.typography.bodyLarge, color = z.muted, modifier = Modifier.padding(vertical = 16.dp))
                    ZButton("Ещё раз", { reload++ }, Modifier.fillMaxWidth())
                }
                is OfferState.Ready -> OfferBody(s.offer, buying, buyError) { buy(s.offer) }
            }
        }
        TopBar(null, onBack)
    }
}

@Composable
private fun OfferBody(offer: Offer, buying: Boolean, error: String?, onBuy: () -> Unit) {
    val z = LocalZColors.current
    Column(Modifier.fillMaxSize()) {
        Column(
            Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).windowInsetsPadding(WindowInsets.statusBars).padding(top = 74.dp, bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(18.dp),
        ) {
            Row(Modifier.clip(CircleShape).background(Brand.Ink).padding(horizontal = 12.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Rounded.ConfirmationNumber, null, tint = Brand.Yellow, modifier = Modifier.size(16.dp))
                Spacer(Modifier.size(6.dp))
                Text("СОБЫТИЕ", style = MaterialTheme.typography.labelMedium, color = Brand.Yellow)
            }
            Text(offer.title, style = MaterialTheme.typography.displayMedium, color = z.ink)
            Column(Modifier.fillMaxWidth().glass(RoundedCornerShape(26.dp), z.dark).padding(18.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                offer.whenText?.let { Fact(Icons.Rounded.CalendarMonth, "Когда", it) }
                offer.venue?.let { Fact(Icons.Rounded.Place, "Где", it) }
                Fact(Icons.Rounded.Shield, "Приватность", "Без аккаунта и email. Платёж в shielded ZEC.")
            }
            offer.description?.let { Text(it, style = MaterialTheme.typography.bodyLarge, color = z.ink.copy(alpha = .85f)) }
        }
        // Buy panel.
        Column(
            Modifier.fillMaxWidth().padding(horizontal = 12.dp).windowInsetsPadding(WindowInsets.navigationBars).padding(bottom = 10.dp)
                .glass(RoundedCornerShape(32.dp), z.dark).padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(verticalAlignment = Alignment.Bottom) {
                Text(offer.priceKzt ?: "—", style = MaterialTheme.typography.headlineLarge, color = z.ink)
                Spacer(Modifier.size(10.dp))
                offer.priceZec?.let { Text("≈ $it ZEC", style = MaterialTheme.typography.titleMedium, color = z.muted, modifier = Modifier.padding(bottom = 3.dp)) }
                Spacer(Modifier.weight(1f))
            }
            if (offer.seatsLeft != null && offer.capacity != null && offer.capacity > 0) {
                val frac = offer.seatsLeft.toFloat() / offer.capacity
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("Осталось ${offer.seatsLeft} из ${offer.capacity}", style = MaterialTheme.typography.bodyMedium, color = if (offer.seatsLeft <= 5) Brand.Red else z.muted)
                    LinearProgressIndicator(progress = { frac }, Modifier.fillMaxWidth().height(6.dp).clip(CircleShape), color = Brand.YellowDeep, trackColor = z.ink.copy(alpha = .08f), strokeCap = StrokeCap.Round, gapSize = 0.dp, drawStopIndicator = {})
                }
            }
            error?.let { Text(it, color = Brand.Red, style = MaterialTheme.typography.bodyMedium) }
            if (offer.soldOut) ZButton("Мест нет", {}, Modifier.fillMaxWidth(), enabled = false)
            else ZButton(if (buying) "Создаём пропуск…" else "Купить билет", onBuy, Modifier.fillMaxWidth(), enabled = !buying)
        }
    }
}

@Composable
private fun Fact(icon: ImageVector, label: String, value: String) {
    val z = LocalZColors.current
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(Brand.Yellow.copy(alpha = .22f)), contentAlignment = Alignment.Center) {
            Icon(icon, null, tint = if (z.dark) Brand.Yellow else Brand.Ink, modifier = Modifier.size(20.dp))
        }
        Spacer(Modifier.size(14.dp))
        Column {
            Text(label, style = MaterialTheme.typography.labelMedium, color = z.muted)
            Text(value, style = MaterialTheme.typography.titleMedium, color = z.ink)
        }
    }
}
