package kz.systm.zpass.nativeapp.ui.screens

import android.content.Intent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Key
import androidx.compose.material.icons.rounded.Payments
import androidx.compose.material.icons.rounded.QrCodeScanner

import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import kz.systm.zpass.nativeapp.crypto.PassCrypto
import kz.systm.zpass.nativeapp.data.Api
import kz.systm.zpass.nativeapp.data.PassStore
import kz.systm.zpass.nativeapp.ui.components.PassCard
import kz.systm.zpass.nativeapp.ui.components.TopBar
import kz.systm.zpass.nativeapp.ui.components.ZButton
import kz.systm.zpass.nativeapp.ui.components.glass
import kz.systm.zpass.nativeapp.ui.copy
import kz.systm.zpass.nativeapp.ui.fx.MeshBackground
import kz.systm.zpass.nativeapp.ui.fx.rememberTilt
import kz.systm.zpass.nativeapp.ui.sharedCard
import kz.systm.zpass.nativeapp.ui.theme.Brand
import kz.systm.zpass.nativeapp.ui.theme.LocalZColors

@Composable
fun PassScreen(orderId: String, onBack: () -> Unit, onScan: () -> Unit, onPay: () -> Unit) {
    val ctx = LocalContext.current
    val z = LocalZColors.current
    val store = remember { PassStore.get(ctx) }
    val passes by store.passes.collectAsState()
    val pass = passes.firstOrNull { it.orderId == orderId }
    val tilt by rememberTilt()
    val snack = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    var confirmDelete by remember { mutableStateOf(false) }

    LaunchedEffect(orderId) {
        if (pass != null && !pass.paid) runCatching { Api.order(orderId) }.onSuccess { o -> store.update(orderId) { it.copy(status = o.status) } }
    }

    Box(Modifier.fillMaxSize()) {
        MeshBackground()
        if (pass != null) Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 24.dp).windowInsetsPadding(WindowInsets.statusBars).padding(top = 74.dp)
                .windowInsetsPadding(WindowInsets.navigationBars).padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            PassCard(pass, Modifier.sharedCard("card-${pass.orderId}"), tilt = tilt, interactive = true, big = true)
            Text("Наклони телефон или потяни карточку — голограмма живая.", style = MaterialTheme.typography.bodySmall, color = z.muted, modifier = Modifier.align(Alignment.CenterHorizontally))
            if (pass.paid) {
                ZButton("Пройти: сканировать QR на входе", onScan, Modifier.fillMaxWidth(), icon = Icons.Rounded.QrCodeScanner)
            } else {
                ZButton("К оплате", onPay, Modifier.fillMaxWidth(), icon = Icons.Rounded.Payments)
            }
            Column(Modifier.fillMaxWidth().glass(RoundedCornerShape(26.dp), z.dark).padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Rounded.Key, null, tint = Brand.YellowDeep)
                    Spacer(Modifier.size(10.dp))
                    Text("Ссылка-бэкап", style = MaterialTheme.typography.titleLarge, color = z.ink)
                }
                Text("В ней ключ пропуска. Кто её откроет — тот и пройдёт. Храни как пароль, никому не пересылай.", style = MaterialTheme.typography.bodyMedium, color = z.muted)
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    ZButton("Скопировать", {
                        copy(ctx, "ZPass backup", PassCrypto.backupLink(Api.base, pass.orderId, pass.offerId, pass.secretHex))
                        scope.launch { snack.showSnackbar("Ссылка-бэкап скопирована") }
                    }, Modifier.weight(1f), primary = false, height = 50.dp)
                    ZButton("Поделиться", {
                        val i = Intent(Intent.ACTION_SEND).setType("text/plain")
                            .putExtra(Intent.EXTRA_TEXT, PassCrypto.backupLink(Api.base, pass.orderId, pass.offerId, pass.secretHex))
                        ctx.startActivity(Intent.createChooser(i, "Сохранить бэкап пропуска"))
                    }, Modifier.weight(1f), primary = false, height = 50.dp)
                }
            }
            Column(Modifier.fillMaxWidth().glass(RoundedCornerShape(26.dp), z.dark).padding(18.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("Как пройти", style = MaterialTheme.typography.titleLarge, color = z.ink)
                Text("На входе у контролёра QR-код. Отсканируй его здесь — телефон подпишет одноразовый вызов ключом пропуска. Имя и email не нужны.", style = MaterialTheme.typography.bodyMedium, color = z.muted)
            }
        }
        TopBar(null, onBack) {
            IconButton({ confirmDelete = true }) { Icon(Icons.Rounded.DeleteOutline, "Удалить пропуск", tint = z.muted) }
        }
        SnackbarHost(snack, Modifier.align(Alignment.BottomCenter).windowInsetsPadding(WindowInsets.navigationBars).padding(16.dp))
    }
    if (confirmDelete) AlertDialog(
        onDismissRequest = { confirmDelete = false },
        title = { Text("Удалить пропуск?") },
        text = { Text("Ключ сотрётся с телефона. Без ссылки-бэкапа пропуск не вернуть.") },
        confirmButton = { TextButton({ confirmDelete = false; store.delete(orderId); onBack() }) { Text("Удалить", color = Brand.Red) } },
        dismissButton = { TextButton({ confirmDelete = false }) { Text("Отмена") } },
    )
}
