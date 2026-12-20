package kz.systm.zpass.nativeapp.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ContentPaste
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import kz.systm.zpass.nativeapp.crypto.PassCrypto
import kz.systm.zpass.nativeapp.data.Api
import kz.systm.zpass.nativeapp.data.PassStore
import kz.systm.zpass.nativeapp.data.StoredPass
import kz.systm.zpass.nativeapp.ui.components.TopBar
import kz.systm.zpass.nativeapp.ui.components.ZButton
import kz.systm.zpass.nativeapp.ui.components.glass
import kz.systm.zpass.nativeapp.ui.fx.Haptics
import kz.systm.zpass.nativeapp.ui.fx.MeshBackground
import kz.systm.zpass.nativeapp.ui.pasteText
import kz.systm.zpass.nativeapp.ui.theme.Brand
import kz.systm.zpass.nativeapp.ui.theme.LocalZColors

/** Brings a pass in from its backup link `…/p/<orderId>#k=<seed>&o=<offerId>`. Only the order status is asked of the server. */
@Composable
fun ImportScreen(initial: String, onBack: () -> Unit, onImported: (String) -> Unit) {
    val ctx = LocalContext.current
    val z = LocalZColors.current
    val scope = rememberCoroutineScope()
    var text by remember { mutableStateOf(initial) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    fun run() {
        val b = PassCrypto.parseBackupLink(text)
        if (b == null) { error = "Ссылка неполная. Нужна вся ссылка вместе с частью после #."; return }
        busy = true; error = null
        scope.launch {
            val pub = PassCrypto.pubkeyFromSecret(b.secretHex)
            val order = runCatching { Api.order(b.orderId) }.getOrNull()
            if (order != null && order.fingerprint.isNotBlank() && order.fingerprint != PassCrypto.fingerprint(pub)) {
                error = "Ключ в ссылке не подходит к этому заказу."; busy = false; return@launch
            }
            val store = PassStore.get(ctx)
            val existing = store.get(b.orderId)
            val meta = if (existing == null) Api.passMeta(b.orderId) else null
            store.save(
                existing?.copy(secretHex = b.secretHex, pubkeyHex = pub, status = order?.status ?: existing.status) ?: StoredPass(
                    orderId = b.orderId, offerId = b.offerId, offerTitle = meta?.first ?: "Пропуск", whenText = meta?.second, venue = null,
                    secretHex = b.secretHex, pubkeyHex = pub, createdAt = System.currentTimeMillis(), status = order?.status ?: "awaiting",
                ),
            )
            Haptics.success(ctx)
            busy = false
            onImported(b.orderId)
        }
    }
    LaunchedEffect(Unit) { if (PassCrypto.parseBackupLink(initial) != null) run() }

    Box(Modifier.fillMaxSize()) {
        MeshBackground()
        Column(Modifier.fillMaxSize().padding(horizontal = 22.dp).windowInsetsPadding(WindowInsets.statusBars).padding(top = 74.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Text("Импорт пропуска", style = MaterialTheme.typography.displaySmall, color = z.ink)
            Text("Вставь ссылку-бэкап. Ключ из неё сохранится только в защищённом хранилище этого телефона.", style = MaterialTheme.typography.bodyLarge, color = z.muted)
            Column(Modifier.fillMaxWidth().glass(RoundedCornerShape(26.dp), z.dark).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedTextField(
                    text, { text = it; error = null }, Modifier.fillMaxWidth(), placeholder = { Text("https://…/p/…#k=…") },
                    isError = error != null, supportingText = error?.let { { Text(it) } }, shape = RoundedCornerShape(18.dp), maxLines = 3,
                    colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = Brand.YellowDeep, cursorColor = Brand.YellowDeep),
                )
                ZButton("Вставить из буфера", { text = pasteText(ctx); error = null }, Modifier.fillMaxWidth(), primary = false, icon = Icons.Rounded.ContentPaste, height = 50.dp)
                ZButton(if (busy) "Импортируем…" else "Импортировать", ::run, Modifier.fillMaxWidth(), enabled = !busy && text.isNotBlank())
            }
        }
        TopBar(null, onBack)
    }
}
