package kz.systm.zpass.nativeapp.ui.components

import android.graphics.RuntimeShader
import android.os.Build
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.animation.core.VectorConverter
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.PathOperation
import androidx.compose.ui.graphics.ShaderBrush
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch
import kz.systm.zpass.nativeapp.R
import kz.systm.zpass.nativeapp.data.StoredPass
import kz.systm.zpass.nativeapp.ui.fx.Shaders
import kz.systm.zpass.nativeapp.ui.fx.rememberTime
import kz.systm.zpass.nativeapp.ui.theme.Brand
import kz.systm.zpass.nativeapp.ui.theme.LocalReduceMotion
import kz.systm.zpass.nativeapp.ui.theme.Mono
import kotlin.math.cos
import kotlin.math.sin

/** Rounded card with two semicircle notches, like a torn-off ticket stub. */
class TicketShape(private val notchAt: Float = 0.66f, private val notch: Float = 14f, private val corner: Float = 30f) : Shape {
    override fun createOutline(size: Size, layoutDirection: LayoutDirection, density: Density): Outline {
        val r = corner * density.density
        val n = notch * density.density
        val y = size.height * notchAt
        val base = Path().apply { addRoundRect(RoundRect(Rect(Offset.Zero, size), CornerRadius(r))) }
        val holes = Path().apply {
            addOval(Rect(Offset(0f, y), n))
            addOval(Rect(Offset(size.width, y), n))
        }
        return Outline.Generic(Path.combine(PathOperation.Difference, base, holes))
    }
}

fun statusText(p: StoredPass): Pair<String, Color> = when {
    p.orderId == "demo" -> "Демо" to Brand.Yellow
    p.checkedInAt != null -> "Использован" to Color(0xFF9AA0A6)
    p.status == "paid" -> "Оплачен" to Color(0xFF2BD47D)
    p.status == "seen" -> "Платёж виден" to Brand.Amber
    p.status == "underpaid" -> "Недоплата" to Color(0xFFFF6B6B)
    else -> "Ждёт оплаты" to Brand.Amber
}

/**
 * The pass: ink ticket, guilloche rosette, holographic foil that follows device tilt (AGSL on 33+) and finger drag.
 * `tilt` comes from rememberTilt(); when `interactive`, dragging the card tilts it too and it springs back.
 */
@Composable
fun PassCard(
    pass: StoredPass,
    modifier: Modifier = Modifier,
    tilt: Offset = Offset.Zero,
    interactive: Boolean = false,
    big: Boolean = false,
) {
    val reduce = LocalReduceMotion.current
    val drag = remember { Animatable(Offset.Zero, Offset.VectorConverter) }
    val scope = rememberCoroutineScope()
    val time = rememberTime(running = !reduce)
    val shape = remember(big) { TicketShape(notchAt = if (big) 0.68f else 0.64f) }
    val (statusLabel, statusColor) = statusText(pass)
    val t = Offset((tilt.x + drag.value.x).coerceIn(-1.2f, 1.2f), (tilt.y + drag.value.y).coerceIn(-1.2f, 1.2f))

    Box(
        modifier
            .fillMaxWidth()
            .aspectRatio(if (big) 0.8f else 1.62f)
            .then(
                if (interactive && !reduce) Modifier.pointerInput(Unit) {
                    detectDragGestures(
                        onDragEnd = { scope.launch { drag.animateTo(Offset.Zero, spring(dampingRatio = 0.35f, stiffness = Spring.StiffnessLow)) } },
                        onDragCancel = { scope.launch { drag.animateTo(Offset.Zero, spring(dampingRatio = 0.35f)) } },
                    ) { change, amount ->
                        change.consume()
                        scope.launch { drag.snapTo(Offset((drag.value.x + amount.x / 260f).coerceIn(-1f, 1f), (drag.value.y - amount.y / 260f).coerceIn(-1f, 1f))) }
                    }
                } else Modifier,
            )
            .graphicsLayer {
                rotationY = t.x * 9f
                rotationX = t.y * 9f
                cameraDistance = 14f * density
            }
            .shadow(if (big) 28.dp else 18.dp, shape, ambientColor = Brand.Yellow.copy(alpha = .5f), spotColor = Color.Black.copy(alpha = .55f))
            .clip(shape)
            .border(1.dp, Brush.verticalGradient(listOf(Color.White.copy(alpha = .16f), Color.White.copy(alpha = .03f))), shape)
            .background(Brush.linearGradient(listOf(Color(0xFF23201A), Brand.Ink, Color(0xFF0C0B08)), start = Offset.Zero, end = Offset(900f, 1400f)))
            .drawWithContent {
                // Guilloche: a rosette of thin rotated ellipses, very faint, in yellow.
                val c = Offset(size.width * 0.86f, size.height * (if (big) 0.2f else 0.18f))
                val rr = size.minDimension * 0.55f
                for (i in 0 until 36) {
                    val a = i * (Math.PI / 18).toFloat()
                    val p = Path().apply {
                        for (k in 0..64) {
                            val th = k / 64f * 2 * Math.PI.toFloat()
                            val x = rr * cos(th); val y = rr * 0.38f * sin(th)
                            val px = c.x + x * cos(a) - y * sin(a); val py = c.y + x * sin(a) + y * cos(a)
                            if (k == 0) moveTo(px, py) else lineTo(px, py)
                        }
                    }
                    drawPath(p, Brand.Yellow.copy(alpha = 0.06f), style = Stroke(1f))
                }
                drawCircle(Brush.radialGradient(listOf(Brand.Yellow.copy(alpha = .28f), Color.Transparent), c, rr), rr, c)
                drawContent()
                // Perforation between stub and body.
                val y = size.height * (if (big) 0.68f else 0.64f)
                drawLine(Color.White.copy(alpha = .18f), Offset(22.dp.toPx(), y), Offset(size.width - 22.dp.toPx(), y), 1.5f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 9f)))
            },
    ) {
        Column(Modifier.fillMaxSize().padding(horizontal = 22.dp, vertical = if (big) 26.dp else 18.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Image(painterResource(R.drawable.zpass_logo), null, Modifier.size(if (big) 34.dp else 26.dp).clip(RoundedCornerShape(8.dp)))
                Spacer(Modifier.size(10.dp))
                Text("ZPASS", style = MaterialTheme.typography.labelMedium.copy(fontFamily = Mono, letterSpacing = 2.sp), color = Brand.Cream.copy(alpha = .7f))
                Spacer(Modifier.weight(1f))
                StatusChip(statusLabel, statusColor)
            }
            Spacer(Modifier.weight(if (big) 0.4f else 0.25f))
            Text(
                pass.offerTitle, color = Brand.Cream, maxLines = if (big) 3 else 2, overflow = TextOverflow.Ellipsis,
                style = if (big) MaterialTheme.typography.displaySmall else MaterialTheme.typography.headlineSmall,
            )
            val sub = listOfNotNull(pass.whenText, pass.venue).joinToString(" · ")
            if (sub.isNotBlank()) Text(sub, color = Brand.Cream.copy(alpha = .62f), style = MaterialTheme.typography.bodyMedium, maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(top = 6.dp))
            Spacer(Modifier.weight(1f))
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("НОМЕР ПРОПУСКА", style = MaterialTheme.typography.labelSmall.copy(letterSpacing = 1.4.sp), color = Brand.Cream.copy(alpha = .45f))
                PassNumber(pass.fingerprint, size = if (big) 24.sp else 18.sp, base = Brand.Cream.copy(alpha = .78f))
            }
            if (big) Spacer(Modifier.size(6.dp))
        }
        Foil(Modifier.fillMaxSize(), t, time, strength = if (pass.paid) 1f else 0.45f)
    }
}

@Composable
private fun Foil(modifier: Modifier, tilt: Offset, time: () -> Float, strength: Float) {
    if (Build.VERSION.SDK_INT >= 33) {
        val shader = remember { RuntimeShader(Shaders.FOIL) }
        val brush = remember(shader) { ShaderBrush(shader) }
        Canvas(modifier) {
            shader.setFloatUniform("size", size.width, size.height)
            shader.setFloatUniform("tilt", tilt.x, tilt.y)
            shader.setFloatUniform("t", time() % 1000f)
            shader.setFloatUniform("strength", strength)
            drawRect(brush)
        }
    } else {
        Canvas(modifier) {
            val shift = tilt.x * size.width * 0.6f
            drawRect(
                Brush.linearGradient(
                    listOf(Color.Transparent, Color(0x33FF7AD9), Color(0x4466E3FF), Color(0x55FFF27A), Color(0x3374FFB0), Color.Transparent),
                    start = Offset(shift - size.width * .3f, 0f), end = Offset(shift + size.width * 1.1f, size.height),
                ),
                alpha = strength,
            )
        }
    }
}
