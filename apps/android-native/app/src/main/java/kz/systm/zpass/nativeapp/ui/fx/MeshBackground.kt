package kz.systm.zpass.nativeapp.ui.fx

import android.graphics.RuntimeShader
import android.os.Build
import androidx.annotation.RequiresApi
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameMillis
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ShaderBrush
import kz.systm.zpass.nativeapp.ui.theme.Brand
import kz.systm.zpass.nativeapp.ui.theme.LocalReduceMotion
import kz.systm.zpass.nativeapp.ui.theme.LocalZColors
import kotlin.math.cos
import kotlin.math.sin

/** Seconds since first frame, ticking every frame unless motion is reduced. */
@Composable
fun rememberTime(running: Boolean = true): () -> Float {
    val reduce = LocalReduceMotion.current
    var t by remember { mutableFloatStateOf(7f) }
    LaunchedEffect(reduce, running) {
        if (reduce || !running) return@LaunchedEffect
        val start = withFrameMillis { it }
        while (true) withFrameMillis { t = 7f + (it - start) / 1000f }
    }
    return { t }
}

/** Slowly drifting brand mesh: yellow, warm amber and a cool ink haze on cream (light) or near-black (dark). */
@Composable
fun MeshBackground(modifier: Modifier = Modifier, tint: Color? = null) {
    val z = LocalZColors.current
    val time = rememberTime()
    val c1 = tint ?: Brand.Yellow
    val c2 = if (z.dark) Color(0xFFB8741A) else Color(0xFFFFD98A)
    val c3 = if (z.dark) Color(0xFF3A2F10) else Color(0xFFF6E3B4)
    val a1 = if (z.dark) 0.42f else 0.55f
    if (Build.VERSION.SDK_INT >= 33) {
        AgslMesh(modifier, z.bg, c1.copy(alpha = a1), c2.copy(alpha = if (z.dark) .35f else .6f), c3.copy(alpha = .8f), time)
    } else {
        Canvas(modifier.fillMaxSize()) {
            val t = time()
            drawRect(z.bg)
            fun blob(c: Color, x: Float, y: Float, r: Float) = drawCircle(
                Brush.radialGradient(listOf(c, c.copy(alpha = 0f)), center = Offset(x * size.width, y * size.height), radius = r * size.maxDimension),
                radius = r * size.maxDimension, center = Offset(x * size.width, y * size.height),
            )
            blob(c1.copy(alpha = a1), 0.15f + 0.2f * sin(t * .31f), 0.12f + 0.1f * cos(t * .27f), .55f)
            blob(c2.copy(alpha = .5f), 0.9f + 0.1f * cos(t * .23f), 0.4f + 0.15f * sin(t * .19f), .45f)
            blob(c3.copy(alpha = .7f), 0.35f + 0.25f * sin(t * .17f + 1.3f), 0.92f, .6f)
        }
    }
}

@RequiresApi(33)
@Composable
private fun AgslMesh(modifier: Modifier, bg: Color, c1: Color, c2: Color, c3: Color, time: () -> Float) {
    val shader = remember { RuntimeShader(Shaders.MESH) }
    val brush = remember(shader) { ShaderBrush(shader) }
    Canvas(modifier.fillMaxSize()) {
        shader.setFloatUniform("size", size.width, size.height)
        shader.setFloatUniform("t", time() % 1000f)
        fun u(name: String, c: Color) = shader.setFloatUniform(name, c.red, c.green, c.blue, c.alpha)
        u("bg", bg); u("c1", c1); u("c2", c2); u("c3", c3)
        drawRect(brush)
    }
}
