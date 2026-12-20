package kz.systm.zpass.nativeapp.ui.screens

import android.content.ActivityNotFoundException
import android.content.Intent
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.aspectRatio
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
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.core.net.toUri
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kz.systm.zpass.nativeapp.data.Api
import kz.systm.zpass.nativeapp.data.PassStore
import kz.systm.zpass.nativeapp.data.StoredPass
import kz.systm.zpass.nativeapp.ui.components.PassCard
import kz.systm.zpass.nativeapp.ui.components.QrCode
import kz.systm.zpass.nativeapp.ui.components.TopBar
import kz.systm.zpass.nativeapp.ui.components.ZButton
import kz.systm.zpass.nativeapp.ui.components.glass
import kz.systm.zpass.nativeapp.ui.copy
import kz.systm.zpass.nativeapp.ui.fx.ConfettiBurst
import kz.systm.zpass.nativeapp.ui.fx.Haptics
import kz.systm.zpass.nativeapp.ui.fx.MeshBackground
import kz.systm.zpass.nativeapp.ui.fx.rememberTilt
import kz.systm.zpass.nativeapp.ui.theme.Brand
import kz.systm.zpass.nativeapp.ui.theme.LocalReduceMotion
import kz.systm.zpass.nativeapp.ui.theme.LocalZColors
import kz.systm.zpass.nativeapp.ui.theme.Mono

private fun stepOf(status: String) = when (status) { "seen" -> 1; "paid" -> 2; else -> 0 }

@Composable
fun PayScreen(orderId: String, preview: Boolean = false, onBack: () -> Unit, onOpenPass: (String) -> Unit, onNewPrice: (String) -> Unit) {
    val ctx = LocalContext.current
    val store = remember { PassStore.get(ctx) }
    val passes by store.passes.collectAsState()
    var previewStatus by remember { mutableStateOf<String?>(if (preview) "awaiting" else null) }
    val stored = passes.firstOrNull { it.orderId == orderId }
    // Debug preview (zpass://preview-pay): plays awaiting → seen → paid locally, nothing is stored or sent.
    val pass = if (previewStatus != null) stored?.copy(status = previewStatus!!) else stored
    val snack = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    var confetti by remember { mutableIntStateOf(0) }
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }

    // Poll the order until paid. Status transitions drive the step animation; paid fires the celebration once.
    LaunchedEffect(orderId, preview) {
        if (preview) {
            delay(2500); previewStatus = "seen"; Haptics.tick(ctx)
            delay(2500); previewStatus = "paid"; confetti++; Haptics.success(ctx)
            return@LaunchedEffect
        }
        var last = pass?.status
        while (true) {
            runCatching { Api.order(orderId) }.onSuccess { o ->
                store.update(orderId) { it.copy(status = o.status, expiresAt = it.expiresAt ?: o.expiresAt) }
                if (o.status != last) {
                    if (o.status == "paid") { confetti++; Haptics.success(ctx) } else if (last != null) Haptics.tick(ctx)
                    last = o.status
                }
            }
            if (last == "paid") break
            delay(3000)
        }
    }
    LaunchedEffect(Unit) { while (true) { now = System.currentTimeMillis(); delay(1000) } }

    Box(Modifier.fillMaxSize()) {
        MeshBackground(tint = if (pass?.paid == true) Color(0xFF7BE0A4) else null)
        if (pass == null) {
            Text("Заказ не найден на этом устройстве", Modifier.align(Alignment.Center), color = LocalZColors.current.muted)
        } else {
            Column(
                Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp).windowInsetsPadding(WindowInsets.statusBars).padding(top = 74.dp)
                    .windowInsetsPadding(WindowInsets.navigationBars).padding(bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(18.dp),
            ) {
                Steps(stepOf(pass.status))
                AnimatedContent(
                    pass.status, label = "heading",
                    transitionSpec = { (slideInVertically { it / 2 } + fadeIn()) togetherWith (slideOutVertically { -it / 2 } + fadeOut()) },
                ) { st ->
                    val expired = st != "paid" && st != "seen" && (pass.expiresAt ?: Long.MAX_VALUE) < now
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(
                            when { st == "paid" -> "Оплачено"; st == "seen" -> "Платёж виден"; st == "underpaid" -> "Недоплата"; expired -> "Цена устарела"; else -> "Ждём платёж" },
                            style = MaterialTheme.typography.displaySmall, color = LocalZColors.current.ink,
                        )
                        Text(
                            when {
                                st == "paid" -> "Пропуск готов и сохранён на этом телефоне."
                                st == "seen" -> "Ждём блок, около 30 секунд. Можно не закрывать экран."
                                st == "underpaid" -> "Пропуск пока не выдан. Доплати разницу на тот же адрес."
                                expired -> "Оплатить можно и сейчас, но надёжнее взять новую цену."
                                else -> "Отсканируй QR в кошельке Zcash или открой запрос кнопкой ниже."
                            },
                            style = MaterialTheme.typography.bodyLarge, color = LocalZColors.current.muted,
                        )
                    }
                }
                AnimatedContent(
                    pass.paid, label = "body",
                    transitionSpec = { (fadeIn(tween(400)) + scaleIn(initialScale = .9f, animationSpec = spring(dampingRatio = .6f))) togetherWith fadeOut(tween(200)) },
                ) { paid ->
                    if (paid) PaidPanel(pass) { onOpenPass(pass.orderId) }
                    else PaymentPanel(pass, now, onCopy = { label, v -> copy(ctx, label, v); scope.launch { snack.showSnackbar("Скопировано") } },
                        onWallet = {
                            try { ctx.startActivity(Intent(Intent.ACTION_VIEW, pass.uri!!.toUri())) } catch (_: ActivityNotFoundException) {
                                copy(ctx, "Запрос на оплату", pass.uri!!)
                                scope.launch { snack.showSnackbar("Кошелёк Zcash не найден. Запрос скопирован — вставь его в кошелёк.") }
                            }
                        },
                        onNewPrice = { onNewPrice(pass.offerId) })
                }
            }
        }
        TopBar("Оплата", onBack)
        ConfettiBurst(confetti)
        SnackbarHost(snack, Modifier.align(Alignment.BottomCenter).windowInsetsPadding(WindowInsets.navigationBars).padding(16.dp))
    }
}

@Composable
private fun Steps(step: Int) {
    val z = LocalZColors.current
    val labels = listOf("Ждём платёж", "Платёж виден", "Оплачено")
    val progress by animateFloatAsState(step / 2f, spring(dampingRatio = .7f, stiffness = 120f), label = "steps")
    val reduce = LocalReduceMotion.current
    val pulse by rememberInfiniteTransition(label = "pulse").animateFloat(0f, 1f, infiniteRepeatable(tween(1400), RepeatMode.Restart), label = "p")
    Column(Modifier.fillMaxWidth().glass(RoundedCornerShape(26.dp), z.dark).padding(horizontal = 18.dp, vertical = 16.dp)) {
        Box(Modifier.fillMaxWidth().height(34.dp)) {
            Canvas(Modifier.fillMaxSize()) {
                val y = size.height / 2
                val x0 = 17.dp.toPx(); val x1 = size.width - 17.dp.toPx()
                drawLine(z.ink.copy(alpha = .12f), Offset(x0, y), Offset(x1, y), 4.dp.toPx(), StrokeCap.Round)
                drawLine(Brand.YellowDeep, Offset(x0, y), Offset(x0 + (x1 - x0) * progress, y), 4.dp.toPx(), StrokeCap.Round)
                for (i in 0..2) {
                    val cx = x0 + (x1 - x0) * i / 2f
                    val done = i <= step
                    if (i == step && step < 2 && !reduce) {
                        drawCircle(Brand.Yellow.copy(alpha = (1 - pulse) * .6f), 12.dp.toPx() + pulse * 14.dp.toPx(), Offset(cx, y))
                    }
                    drawCircle(if (done) Brand.Yellow else (if (z.dark) Color(0xFF2A2823) else Color.White), 12.dp.toPx(), Offset(cx, y))
                    drawCircle(if (done) Brand.YellowDeep else z.ink.copy(alpha = .2f), 12.dp.toPx(), Offset(cx, y), style = Stroke(2.dp.toPx()))
                    if (i < step || step == 2) {
                        // check mark
                        val s = 5.dp.toPx()
                        drawLine(Brand.Ink, Offset(cx - s, y), Offset(cx - s * .2f, y + s * .8f), 2.5.dp.toPx(), StrokeCap.Round)
                        drawLine(Brand.Ink, Offset(cx - s * .2f, y + s * .8f), Offset(cx + s * 1.1f, y - s * .8f), 2.5.dp.toPx(), StrokeCap.Round)
                    }
                }
            }
        }
        Row(Modifier.fillMaxWidth().padding(top = 6.dp)) {
            labels.forEachIndexed { i, l ->
                val c by animateColorAsState(if (i <= step) z.ink else z.muted, label = "c$i")
                Text(l, Modifier.weight(1f), style = MaterialTheme.typography.labelMedium, color = c,
                    textAlign = when (i) { 0 -> TextAlign.Start; 1 -> TextAlign.Center; else -> TextAlign.End })
            }
        }
    }
}

@Composable
private fun PaymentPanel(pass: StoredPass, now: Long, onCopy: (String, String) -> Unit, onWallet: () -> Unit, onNewPrice: () -> Unit) {
    val z = LocalZColors.current
    val left = ((pass.expiresAt ?: now) - now).coerceAtLeast(0) / 1000
    val expired = left == 0L && pass.status == "awaiting"
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Column(Modifier.fillMaxWidth().glass(RoundedCornerShape(30.dp), z.dark).padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text("ОТПРАВЬ РОВНО", style = MaterialTheme.typography.labelMedium, color = z.muted)
            Row(verticalAlignment = Alignment.Bottom, modifier = Modifier.padding(top = 4.dp)) {
                Text(pass.quoteZec ?: "—", style = MaterialTheme.typography.displayMedium.copy(fontFamily = Mono), color = z.ink)
                Text(" ZEC", style = MaterialTheme.typography.titleLarge, color = z.muted, modifier = Modifier.padding(bottom = 8.dp))
            }
            pass.amountKzt?.let { Text("${"%,d".format(it).replace(',', ' ')} ₸ · тестнет", style = MaterialTheme.typography.bodyMedium, color = z.muted) }
            Spacer(Modifier.size(18.dp))
            Box(
                Modifier.fillMaxWidth(0.86f).aspectRatio(1f).clip(RoundedCornerShape(26.dp)).background(Color.White).padding(18.dp)
                    .graphicsLayer { alpha = if (expired) .25f else 1f },
            ) {
                pass.uri?.let { QrCode(it, Modifier.fillMaxSize(), label = "QR-код запроса на оплату ${pass.quoteZec} ZEC") }
            }
            Spacer(Modifier.size(14.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Rounded.Schedule, null, tint = if (left < 120) Brand.Red else z.muted, modifier = Modifier.size(18.dp))
                Spacer(Modifier.size(6.dp))
                Text(
                    if (expired) "Цена устарела" else "Цена держится ещё %d:%02d".format(left / 60, left % 60),
                    style = MaterialTheme.typography.titleMedium, color = if (left < 120) Brand.Red else z.ink,
                )
            }
        }
        if (expired) ZButton("Получить новую цену", onNewPrice, Modifier.fillMaxWidth())
        ZButton("Открыть в кошельке", onWallet, Modifier.fillMaxWidth(), icon = Icons.AutoMirrored.Rounded.OpenInNew, primary = !expired, enabled = pass.uri != null)
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            ZButton("Запрос", { pass.uri?.let { onCopy("Запрос на оплату", it) } }, Modifier.weight(1f), icon = Icons.Rounded.ContentCopy, primary = false, height = 50.dp)
            ZButton("Адрес", { pass.address?.let { onCopy("Адрес", it) } }, Modifier.weight(1f), icon = Icons.Rounded.ContentCopy, primary = false, height = 50.dp)
        }
        pass.address?.let {
            Text(it, style = MaterialTheme.typography.bodySmall.copy(fontFamily = Mono), color = z.muted, maxLines = 2, overflow = TextOverflow.MiddleEllipsis)
        }
        Text(
            "Не меняй memo: по нему платёж находит твой пропуск. Тестнет: TAZ считаются как ZEC, для демо.",
            style = MaterialTheme.typography.bodySmall, color = z.muted,
        )
    }
}

@Composable
private fun PaidPanel(pass: StoredPass, onOpen: () -> Unit) {
    val tilt by rememberTilt()
    Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
        PassCard(pass, tilt = tilt, interactive = true)
        Row(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(20.dp)).background(Brand.Green.copy(alpha = .14f)).padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.size(32.dp).clip(CircleShape).background(Brand.Green), contentAlignment = Alignment.Center) {
                Icon(Icons.Rounded.Check, null, tint = Color.White)
            }
            Spacer(Modifier.size(12.dp))
            Text("Платёж подтверждён в сети Zcash", style = MaterialTheme.typography.titleMedium, color = LocalZColors.current.ink)
        }
        ZButton("Открыть пропуск", onOpen, Modifier.fillMaxWidth())
    }
}
