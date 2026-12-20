package kz.systm.zpass.nativeapp.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.ui.graphics.Brush
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBars
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import kz.systm.zpass.nativeapp.ui.theme.LocalZColors

@Composable
fun TopBar(title: String?, onBack: () -> Unit, tint: Color? = null, scrim: Color? = null, actions: @Composable () -> Unit = {}) {
    val z = LocalZColors.current
    val sc = scrim ?: z.bg
    Row(
        Modifier.fillMaxWidth()
            .background(Brush.verticalGradient(0f to sc.copy(alpha = .9f), 0.55f to sc.copy(alpha = .6f), 1f to sc.copy(alpha = 0f)))
            .windowInsetsPadding(WindowInsets.statusBars).padding(start = 16.dp, end = 16.dp, top = 10.dp, bottom = 22.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(46.dp).glass(CircleShape, z.dark).clickable(onClick = onBack), contentAlignment = Alignment.Center) {
            Icon(Icons.AutoMirrored.Rounded.ArrowBack, "Назад", tint = tint ?: z.ink)
        }
        if (title != null) Text(title, Modifier.padding(start = 14.dp), style = MaterialTheme.typography.titleLarge, color = tint ?: z.ink)
        Spacer(Modifier.weight(1f))
        actions()
    }
}
