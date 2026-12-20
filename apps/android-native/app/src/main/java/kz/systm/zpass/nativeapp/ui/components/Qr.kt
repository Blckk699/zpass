package kz.systm.zpass.nativeapp.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel
import kz.systm.zpass.nativeapp.ui.theme.LocalReduceMotion
import kotlin.math.hypot

/** QR with rounded dot modules and soft finder eyes. Modules ripple in from the centre on first show. */
@Composable
fun QrCode(text: String, modifier: Modifier = Modifier, color: Color = Color(0xFF151514), label: String = "QR-код") {
    val matrix = remember(text) {
        QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, 0, 0, mapOf(EncodeHintType.ERROR_CORRECTION to ErrorCorrectionLevel.M, EncodeHintType.MARGIN to 0))
    }
    val reduce = LocalReduceMotion.current
    val progress = remember(text) { Animatable(if (reduce) 1f else 0f) }
    LaunchedEffect(text) { if (!reduce) progress.animateTo(1f, tween(1100)) }
    val n = matrix.width
    Canvas(modifier.semantics { contentDescription = label }) {
        val cell = size.minDimension / n
        val c = (n - 1) / 2f
        val maxD = hypot(c, c)
        val p = progress.value
        fun finder(x: Int, y: Int) = (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7)
        for (y in 0 until n) for (x in 0 until n) {
            if (!matrix[x, y] || finder(x, y)) continue
            val d = hypot(x - c, y - c) / maxD
            val s = ((p * 1.35f - d) * 4f).coerceIn(0f, 1f)
            if (s <= 0f) continue
            val r = cell * 0.46f * s
            drawCircle(color, r, Offset((x + .5f) * cell, (y + .5f) * cell))
        }
        val eye = ((p - 0.1f) * 2.5f).coerceIn(0f, 1f)
        listOf(0 to 0, n - 7 to 0, 0 to n - 7).forEach { (fx, fy) ->
            val o = Offset(fx * cell, fy * cell)
            val k = 0.6f + 0.4f * eye
            val sz = 7 * cell
            val inset = (1 - k) * sz / 2
            drawRoundRect(color.copy(alpha = eye), o + Offset(inset + cell / 2, inset + cell / 2), Size(sz * k - cell, sz * k - cell), CornerRadius(cell * 2.2f), style = Stroke(cell))
            drawRoundRect(color.copy(alpha = eye), o + Offset(2 * cell, 2 * cell), Size(3 * cell, 3 * cell), CornerRadius(cell * 1.1f))
        }
    }
}
