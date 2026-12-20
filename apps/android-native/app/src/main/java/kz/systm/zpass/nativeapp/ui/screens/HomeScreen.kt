package kz.systm.zpass.nativeapp.ui.screens

import android.os.Build
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.ContentPaste
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.QrCodeScanner
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import kz.systm.zpass.nativeapp.R
import kz.systm.zpass.nativeapp.data.StoredPass
import kz.systm.zpass.nativeapp.ui.Link
import kz.systm.zpass.nativeapp.ui.components.PassCard
import kz.systm.zpass.nativeapp.ui.components.ZButton
import kz.systm.zpass.nativeapp.ui.components.glass
import kz.systm.zpass.nativeapp.ui.fx.MeshBackground
import kz.systm.zpass.nativeapp.ui.fx.rememberTilt
import kz.systm.zpass.nativeapp.ui.parseLink
import kz.systm.zpass.nativeapp.ui.pasteText
import kz.systm.zpass.nativeapp.ui.sharedCard
import kz.systm.zpass.nativeapp.ui.theme.Brand
import kz.systm.zpass.nativeapp.ui.theme.LocalReduceMotion
import kz.systm.zpass.nativeapp.ui.theme.LocalZColors

const val DEMO_SLUG = "demo-meetup"

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    passes: List<StoredPass>,
    onOpenPass: (String) -> Unit,
    onLink: (Link) -> Unit,
    onScan: () -> Unit,
) {
    val z = LocalZColors.current
    var sheet by rememberSaveable { mutableStateOf(false) }
    val blur by animateDpAsState(if (sheet) 18.dp else 0.dp, tween(350), label = "blur")
    val tilt by rememberTilt()

    Box(Modifier.fillMaxSize()) {
        MeshBackground()
        Box(Modifier.fillMaxSize().then(if (Build.VERSION.SDK_INT >= 31 && blur > 0.dp) Modifier.blur(blur) else Modifier)) {
            LazyColumn(
                Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 140.dp),
                verticalArrangement = Arrangement.spacedBy(if (passes.size > 1) (-112).dp else 0.dp),
            ) {
                item(key = "header") {
                    Column(Modifier.windowInsetsPadding(WindowInsets.statusBars).padding(top = 18.dp, bottom = if (passes.size > 1) 136.dp else 24.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Image(painterResource(R.drawable.zpass_logo), "ZPass", Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)))
                            Spacer(Modifier.weight(1f))
                            Box(
                                Modifier.size(48.dp).glass(CircleShape, z.dark).clickable(onClick = onScan),
                                contentAlignment = Alignment.Center,
                            ) { Icon(Icons.Rounded.QrCodeScanner, "Сканировать QR на входе", tint = z.ink) }
                        }
                        Spacer(Modifier.size(28.dp))
                        Text("Мои пропуска", style = MaterialTheme.typography.displayMedium, color = z.ink)
                        Text(
                            if (passes.isEmpty()) "Анонимные билеты за shielded ZEC. Ключ живёт только на этом телефоне."
                            else "${passes.size} ${plural(passes.size, "пропуск", "пропуска", "пропусков")} на этом устройстве",
                            style = MaterialTheme.typography.bodyLarge, color = z.muted, modifier = Modifier.padding(top = 8.dp),
                        )
                    }
                }
                if (passes.isEmpty()) item(key = "empty") { EmptyState(onDemo = { onLink(Link.Event(DEMO_SLUG)) }) }
                itemsIndexed(passes, key = { _, p -> p.orderId }) { i, p ->
                    StaggerIn(i) {
                        PassCard(
                            p, tilt = Offset(tilt.x * .6f, tilt.y * .6f),
                            modifier = Modifier
                                .sharedCard("card-${p.orderId}")
                                .clickable(remember { MutableInteractionSource() }, null) { onOpenPass(p.orderId) },
                        )
                    }
                }
            }
            Row(
                Modifier.align(Alignment.BottomCenter).windowInsetsPadding(WindowInsets.navigationBars)
                    .padding(horizontal = 20.dp, vertical = 16.dp).fillMaxWidth()
                    .glass(RoundedCornerShape(36.dp), z.dark).padding(8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                ZButton("Вход по QR", onScan, Modifier.weight(1f), icon = Icons.Rounded.QrCodeScanner, primary = false)
                ZButton("Добавить", { sheet = true }, Modifier.weight(1f), icon = Icons.Rounded.Add)
            }
        }
    }

    if (sheet) {
        val state = rememberModalBottomSheetState(skipPartiallyExpanded = true)
        ModalBottomSheet(onDismissRequest = { sheet = false }, sheetState = state, containerColor = if (z.dark) Color(0xFF1A1916) else Brand.Cream) {
            AddSheet(onLink = { sheet = false; onLink(it) })
        }
    }
}

@Composable
private fun StaggerIn(index: Int, content: @Composable () -> Unit) {
    val reduce = LocalReduceMotion.current
    val a = remember { Animatable(if (reduce) 1f else 0f) }
    LaunchedEffect(Unit) {
        if (!reduce) {
            kotlinx.coroutines.delay(70L * index.coerceAtMost(6))
            a.animateTo(1f, spring(dampingRatio = 0.62f, stiffness = 260f))
        }
    }
    Box(Modifier.graphicsLayer {
        translationY = (1 - a.value) * 220f
        alpha = a.value.coerceIn(0f, 1f)
        val s = 0.92f + 0.08f * a.value
        scaleX = s; scaleY = s
    }) { content() }
}

@Composable
private fun EmptyState(onDemo: () -> Unit) {
    val z = LocalZColors.current
    val demo = remember {
        StoredPass(
            orderId = "demo", offerId = "demo", offerTitle = "Твой первый пропуск", whenText = "Купи билет — он появится здесь",
            venue = null, secretHex = "00".repeat(32), pubkeyHex = "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a",
            createdAt = 0, status = "paid",
        )
    }
    val tilt by rememberTilt()
    Column(verticalArrangement = Arrangement.spacedBy(20.dp)) {
        PassCard(demo, tilt = tilt, interactive = true)
        Column(Modifier.fillMaxWidth().glass(RoundedCornerShape(28.dp), z.dark).padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Rounded.AutoAwesome, null, tint = Brand.YellowDeep)
                Spacer(Modifier.size(10.dp))
                Text("Попробуй на демо-событии", style = MaterialTheme.typography.titleLarge, color = z.ink)
            }
            Text("Zcash-митап в Алматы. Оплата в тестнет-ZEC, пропуск — пара ключей Ed25519, созданная прямо здесь.", style = MaterialTheme.typography.bodyMedium, color = z.muted)
            ZButton("Открыть demo-meetup", onDemo, Modifier.fillMaxWidth())
        }
    }
}

@Composable
private fun AddSheet(onLink: (Link) -> Unit) {
    val z = LocalZColors.current
    val ctx = LocalContext.current
    var text by remember { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    fun submit() {
        val l = parseLink(text)
        if (l == null) error = "Не похоже на ссылку ZPass" else onLink(l)
    }
    Column(Modifier.padding(horizontal = 22.dp).padding(bottom = 36.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Text("Добавить", style = MaterialTheme.typography.headlineMedium, color = z.ink)
        Text("Ссылка на событие (…/o/…) или ссылка-бэкап пропуска (…/p/…#k=…).", style = MaterialTheme.typography.bodyMedium, color = z.muted)
        OutlinedTextField(
            text, { text = it; error = null }, Modifier.fillMaxWidth(),
            placeholder = { Text("https://zpass.systm.kz/o/…") }, singleLine = true, isError = error != null,
            supportingText = error?.let { { Text(it) } },
            shape = RoundedCornerShape(18.dp),
            trailingIcon = {
                Icon(Icons.Rounded.ContentPaste, "Вставить", Modifier.clip(CircleShape).clickable { text = pasteText(ctx); error = null }.padding(8.dp))
            },
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Go), keyboardActions = KeyboardActions(onGo = { submit() }),
            colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = Brand.YellowDeep, cursorColor = Brand.YellowDeep),
        )
        ZButton("Открыть", ::submit, Modifier.fillMaxWidth(), enabled = text.isNotBlank())
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            ZButton("Демо-событие", { onLink(Link.Event(DEMO_SLUG)) }, Modifier.weight(1f), primary = false, icon = Icons.Rounded.AutoAwesome, height = 50.dp)
            ZButton("Из бэкапа", { onLink(Link.Backup(text)) }, Modifier.weight(1f), primary = false, icon = Icons.Rounded.Download, height = 50.dp)
        }
    }
}

fun plural(n: Int, one: String, few: String, many: String): String {
    val m10 = n % 10
    val m100 = n % 100
    return when {
        m10 == 1 && m100 != 11 -> one
        m10 in 2..4 && m100 !in 12..14 -> few
        else -> many
    }
}
