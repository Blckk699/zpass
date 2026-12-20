package kz.systm.zpass.nativeapp.ui.fx

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.translate
import kz.systm.zpass.nativeapp.ui.theme.Brand
import kz.systm.zpass.nativeapp.ui.theme.LocalReduceMotion
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

private class Bit(
    var x: Float, var y: Float, var vx: Float, var vy: Float,
    var rot: Float, val vr: Float, val w: Float, val h: Float, val color: Color, val wobble: Float, val circle: Boolean,
)

private val palette = listOf(Brand.Yellow, Brand.Yellow, Color(0xFFFFE08A), Brand.Cream, Brand.Ink, Color(0xFF12A150), Color(0xFFFF8A3D))

/** Two cannons from the bottom corners plus a top shower. Physics in fractions of the canvas per second. */
@Composable
fun ConfettiBurst(trigger: Int, modifier: Modifier = Modifier) {
    if (trigger == 0 || LocalReduceMotion.current) return
    val bits = remember(trigger) {
        val r = Random(trigger)
        List(170) { i ->
            val side = i % 3
            val (x, y, angle) = when (side) {
                0 -> Triple(0.02f, 1.0f, -65f + r.nextFloat() * 30f)
                1 -> Triple(0.98f, 1.0f, -115f - r.nextFloat() * 30f + 0f)
                else -> Triple(r.nextFloat(), -0.05f, 90f)
            }
            val speed = if (side == 2) 0.15f + r.nextFloat() * .2f else 1.1f + r.nextFloat() * 0.9f
            val rad = Math.toRadians(angle.toDouble())
            Bit(
                x, y, (cos(rad) * speed).toFloat() * 0.6f, (sin(rad) * speed).toFloat(),
                r.nextFloat() * 360f, -400f + r.nextFloat() * 800f, 7f + r.nextFloat() * 7f, 4f + r.nextFloat() * 8f,
                palette[r.nextInt(palette.size)], r.nextFloat() * 6f, r.nextInt(5) == 0,
            )
        }
    }
    var frame by remember(trigger) { mutableLongStateOf(0L) }
    var alive by remember(trigger) { mutableLongStateOf(1L) }
    LaunchedEffect(trigger) {
        var last = withFrameNanos { it }
        val start = last
        while (alive == 1L) withFrameNanos { now ->
            val dt = ((now - last) / 1e9f).coerceAtMost(0.05f)
            last = now
            bits.forEach {
                it.vy += 1.25f * dt
                it.vx *= 0.985f
                it.vy *= 0.985f
                it.x += it.vx * dt + sin((now - start) / 1e9f * it.wobble) * 0.0008f
                it.y += it.vy * dt
                it.rot += it.vr * dt
            }
            frame = now
            if ((now - start) > 4_500_000_000L) alive = 0L
        }
    }
    if (alive == 0L) return
    Canvas(modifier.fillMaxSize()) {
        @Suppress("UNUSED_EXPRESSION") frame
        val d = density
        bits.forEach { b ->
            if (b.y > 1.1f) return@forEach
            translate(b.x * size.width, b.y * size.height) {
                rotate(b.rot, Offset.Zero) {
                    val flip = kotlin.math.abs(cos(b.rot / 57f))
                    if (b.circle) drawCircle(b.color, radius = b.w * d / 2.2f, center = Offset.Zero)
                    else drawRoundRect(
                        b.color, topLeft = Offset(-b.w * d / 2, -b.h * d * flip / 2), size = Size(b.w * d, b.h * d * flip.coerceAtLeast(.15f)),
                        cornerRadius = CornerRadius(1.5f * d),
                    )
                }
            }
        }
    }
}
