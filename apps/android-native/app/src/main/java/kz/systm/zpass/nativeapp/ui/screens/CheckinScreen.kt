package kz.systm.zpass.nativeapp.ui.screens

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathMeasure
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kz.systm.zpass.nativeapp.BuildConfig
import kz.systm.zpass.nativeapp.crypto.PassCrypto
import kz.systm.zpass.nativeapp.data.Api
import kz.systm.zpass.nativeapp.data.ApiException
import kz.systm.zpass.nativeapp.data.PassStore
import kz.systm.zpass.nativeapp.data.StoredPass
import kz.systm.zpass.nativeapp.ui.components.PassCard
import kz.systm.zpass.nativeapp.ui.components.PassNumber
import kz.systm.zpass.nativeapp.ui.components.TopBar
import kz.systm.zpass.nativeapp.ui.components.ZButton
import kz.systm.zpass.nativeapp.ui.fx.Haptics
import kz.systm.zpass.nativeapp.ui.fx.MeshBackground
import kz.systm.zpass.nativeapp.ui.theme.Brand
import kz.systm.zpass.nativeapp.ui.theme.LocalReduceMotion
import kz.systm.zpass.nativeapp.ui.theme.LocalZColors
import kotlin.math.hypot

private sealed interface CheckState {
    data object Loading : CheckState
    data class Choose(val passes: List<StoredPass>, val offerId: String, val purpose: String) : CheckState
    data class Signing(val pass: StoredPass) : CheckState
    data class Admitted(val pass: StoredPass) : CheckState
    data class Denied(val reason: String, val pass: StoredPass?) : CheckState
    data class Info(val title: String, val body: String) : CheckState
}

private val REASON = mapOf(
    "already_used" to ("По этому пропуску уже прошли." to "Один пропуск — один вход."),
    "wrong_event" to ("Этот пропуск на другое событие." to "Найди нужный в «Моих пропусках»."),
    "bad_signature" to ("Ключ на этом телефоне не подходит к пропуску." to "Открой ссылку-бэкап, чтобы вернуть верный ключ."),
    "unknown_order" to ("ZPass не знает этот пропуск." to "Найди нужный в «Моих пропусках»."),
)

@Composable
fun CheckinScreen(challengeId: String, onDone: () -> Unit) {
    val ctx = LocalContext.current
    val store = remember { PassStore.get(ctx) }
    val scope = rememberCoroutineScope()
    var state by remember { mutableStateOf<CheckState>(CheckState.Loading) }

    suspend fun submit(pass: StoredPass, offerId: String, purpose: String) {
        state = CheckState.Signing(pass)
        val started = System.currentTimeMillis()
        val next: CheckState = try {
            val sig = PassCrypto.signChallenge(pass.secretHex, purpose, challengeId, offerId)
            val r = Api.respond(challengeId, pass.orderId, pass.pubkeyHex, sig)
            when {
                r.ok -> CheckState.Admitted(pass)
                r.reason in REASON -> CheckState.Denied(r.reason!!, pass)
                r.reason == "not_paid" -> CheckState.Info("Пропуск ещё не оплачен", "Дождись подтверждения платежа, около 30 секунд, и отсканируй новый код.")
                r.reason == "expired" -> CheckState.Info("Код устарел", "Попроси контролёра обновить QR и отсканируй снова.")
                r.reason == "rate_limited" -> CheckState.Info("Слишком много попыток", "Подожди минуту и попробуй снова.")
                else -> CheckState.Info("Нет связи", "Нет связи с сервером. Проверь интернет и попробуй снова.")
            }
        } catch (_: Exception) {
            CheckState.Info("Нет связи", "Нет связи с сервером. Проверь интернет и попробуй снова.")
        }
        val wait = 650 - (System.currentTimeMillis() - started)
        if (wait > 0) delay(wait)
        state = next
        when (next) {
            is CheckState.Admitted -> { Haptics.success(ctx); store.update(pass.orderId) { it.copy(checkedInAt = System.currentTimeMillis(), status = "paid") } }
            is CheckState.Denied -> Haptics.error(ctx)
            else -> Unit
        }
    }

    LaunchedEffect(challengeId) {
        // Debug builds only: preview the result screens without a live checker (zpass://c/preview-ok, preview-deny).
        if (BuildConfig.DEBUG && challengeId.startsWith("preview-")) {
            val p = store.passes.value.firstOrNull() ?: return@LaunchedEffect
            delay(700)
            state = if (challengeId == "preview-ok") CheckState.Admitted(p) else CheckState.Denied("already_used", p)
            if (state is CheckState.Admitted) Haptics.success(ctx) else Haptics.error(ctx)
            return@LaunchedEffect
        }
        try {
            val ch = Api.challenge(challengeId)
            if (ch.status != "open") { state = CheckState.Info("Код устарел", "Попроси контролёра обновить QR и отсканируй снова."); return@LaunchedEffect }
            val mine = store.passes.value.filter { it.offerId == ch.offerId }
            when (mine.size) {
                0 -> state = CheckState.Info("Нет пропуска на это событие", "На этом телефоне нет пропуска для этого входа. Купи билет или импортируй ссылку-бэкап.")
                1 -> submit(mine[0], ch.offerId, ch.purpose)
                else -> state = CheckState.Choose(mine.sortedBy { it.createdAt }, ch.offerId, ch.purpose)
            }
        } catch (e: ApiException) {
            state = if (e.code == "expired") CheckState.Info("Код устарел", "Попроси контролёра обновить QR и отсканируй снова.")
            else CheckState.Info("Нет связи", "Нет связи с сервером. Проверь интернет и попробуй снова.")
        } catch (_: Exception) {
            state = CheckState.Info("Нет связи", "Нет связи с сервером. Проверь интернет и попробуй снова.")
        }
    }

    AnimatedContent(state, transitionSpec = { fadeIn(tween(220)) togetherWith fadeOut(tween(220)) }, contentKey = { it::class }, label = "check") { s ->
        when (s) {
            CheckState.Loading -> Plain(null, null, onDone) { Spinner("Проверяем код…") }
            is CheckState.Signing -> Plain(null, null, onDone) { Spinner("Подписываем ключом пропуска…") }
            is CheckState.Choose -> Plain("Какой пропуск?", "На это событие у тебя несколько пропусков.", onDone) {
                Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    s.passes.forEach { p -> PassCard(p, Modifier.clickable { scope.launch { submit(p, s.offerId, s.purpose) } }) }
                }
            }
            is CheckState.Info -> Plain(s.title, s.body, onDone) { ZButton("Мои пропуска", onDone, Modifier.fillMaxWidth()) }
            is CheckState.Admitted -> Signal(true, "Проходи", "Пропуск принят. Контролёр тоже это видит.", null, s.pass, onDone)
            is CheckState.Denied -> REASON.getValue(s.reason).let { (r, fix) -> Signal(false, "Не принято", r, fix, s.pass, onDone) }
        }
    }
}

@Composable
private fun Spinner(text: String) {
    val z = LocalZColors.current
    val reduce = LocalReduceMotion.current
    val rot by rememberInfiniteTransition(label = "spin").animateFloat(0f, 360f, infiniteRepeatable(tween(1100)), label = "r")
    val breathe by rememberInfiniteTransition(label = "b").animateFloat(.85f, 1f, infiniteRepeatable(tween(900), RepeatMode.Reverse), label = "s")
    Column(Modifier.fillMaxWidth().padding(top = 80.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Canvas(Modifier.size(96.dp)) {
            val k = if (reduce) 1f else breathe
            drawCircle(Brand.Yellow.copy(alpha = .25f), size.minDimension / 2 * k)
            drawArc(Brand.YellowDeep, if (reduce) 0f else rot, 260f, false, style = Stroke(6.dp.toPx(), cap = StrokeCap.Round),
                topLeft = Offset(10.dp.toPx(), 10.dp.toPx()), size = androidx.compose.ui.geometry.Size(size.width - 20.dp.toPx(), size.height - 20.dp.toPx()))
        }
        Spacer(Modifier.size(24.dp))
        Text(text, style = MaterialTheme.typography.titleLarge, color = z.ink)
    }
}

@Composable
private fun Plain(title: String?, body: String?, onBack: () -> Unit, content: @Composable () -> Unit) {
    val z = LocalZColors.current
    Box(Modifier.fillMaxSize()) {
        MeshBackground()
        Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp).windowInsetsPadding(WindowInsets.statusBars).padding(top = 74.dp)
                .windowInsetsPadding(WindowInsets.navigationBars).padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            title?.let { Text(it, style = MaterialTheme.typography.displaySmall, color = z.ink) }
            body?.let { Text(it, style = MaterialTheme.typography.bodyLarge, color = z.muted) }
            content()
        }
        TopBar(null, onBack)
    }
}

/** Full-screen green / red: the colour floods out from the centre in a circle, then the mark draws itself. */
@Composable
private fun Signal(admit: Boolean, title: String, line: String, fix: String?, pass: StoredPass?, onDone: () -> Unit) {
    val reduce = LocalReduceMotion.current
    val reveal = remember { Animatable(if (reduce) 1f else 0f) }
    val mark = remember { Animatable(if (reduce) 1f else 0f) }
    val pop = remember { Animatable(if (reduce) 1f else .6f) }
    LaunchedEffect(Unit) {
        if (reduce) return@LaunchedEffect
        launch { reveal.animateTo(1f, tween(520, easing = FastOutSlowInEasing)) }
        delay(260)
        launch { pop.animateTo(1f, spring(dampingRatio = .45f, stiffness = 300f)) }
        mark.animateTo(1f, tween(480, easing = FastOutSlowInEasing))
    }
    val top = if (admit) Brand.Green else Brand.Red
    val deep = if (admit) Brand.GreenDeep else Brand.RedDeep
    Box(Modifier.fillMaxSize()) {
        Canvas(Modifier.fillMaxSize()) {
            val c = Offset(size.width / 2, size.height * .32f)
            val maxR = hypot(size.width, size.height)
            drawCircle(androidx.compose.ui.graphics.Brush.radialGradient(listOf(top, deep), c, maxR * .9f), maxR * reveal.value, c)
            // mark
            val r = 64.dp.toPx() * pop.value
            drawCircle(Color.White.copy(alpha = .18f * reveal.value), r * 1.5f, c)
            drawCircle(Color.White.copy(alpha = reveal.value), r, c, style = Stroke(5.dp.toPx()))
            val p = Path().apply {
                if (admit) {
                    moveTo(c.x - r * .42f, c.y + r * .02f); lineTo(c.x - r * .1f, c.y + r * .34f); lineTo(c.x + r * .45f, c.y - r * .3f)
                } else {
                    moveTo(c.x - r * .35f, c.y - r * .35f); lineTo(c.x + r * .35f, c.y + r * .35f)
                    moveTo(c.x + r * .35f, c.y - r * .35f); lineTo(c.x - r * .35f, c.y + r * .35f)
                }
            }
            val pm = PathMeasure().apply { setPath(p, false) }
            val seg = Path()
            if (admit) pm.getSegment(0f, pm.length * mark.value, seg, true) else {
                seg.addPath(p)
            }
            drawPath(seg, Color.White.copy(alpha = if (admit) 1f else mark.value), style = Stroke(9.dp.toPx(), cap = StrokeCap.Round, join = StrokeJoin.Round))
        }
        Column(
            Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.statusBars).windowInsetsPadding(WindowInsets.navigationBars).padding(24.dp),
            verticalArrangement = Arrangement.Bottom,
        ) {
            Text(title, color = Color.White, style = MaterialTheme.typography.displayLarge.copy(fontSize = 64.sp, lineHeight = 64.sp))
            Spacer(Modifier.size(12.dp))
            Text(line, color = Color.White, style = MaterialTheme.typography.headlineSmall.copy(fontWeight = androidx.compose.ui.text.font.FontWeight.SemiBold))
            fix?.let { Text(it, color = Color.White.copy(alpha = .85f), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(top = 6.dp)) }
            pass?.let {
                Spacer(Modifier.size(24.dp))
                Text(it.offerTitle, color = Color.White, style = MaterialTheme.typography.titleMedium)
                PassNumber(it.fingerprint, size = 26.sp, base = Color.White.copy(alpha = .72f), accent = Color.White)
            }
            Spacer(Modifier.size(28.dp))
            ZButton("Готово", onDone, Modifier.fillMaxWidth(), container = Color.White, content = deep)
        }
    }
}
