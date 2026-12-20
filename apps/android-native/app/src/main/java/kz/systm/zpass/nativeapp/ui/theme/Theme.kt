package kz.systm.zpass.nativeapp.ui.theme

import android.provider.Settings
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import kz.systm.zpass.nativeapp.R

object Brand {
    val Yellow = Color(0xFFF4B728)
    val YellowDeep = Color(0xFFE09A00)
    val Ink = Color(0xFF17150F)
    val Cream = Color(0xFFFAF7EF)
    val Dark = Color(0xFF0F0F0E)
    val Green = Color(0xFF12A150)
    val GreenDeep = Color(0xFF0B7A3B)
    val Red = Color(0xFFD7263D)
    val RedDeep = Color(0xFFA3122A)
    val Amber = Color(0xFFFFB020)
}

@Immutable
data class ZColors(
    val dark: Boolean,
    val bg: Color,
    val ink: Color,
    val muted: Color,
    val glass: Color,
    val glassStroke: Color,
    val card: Color,
    val cardInk: Color,
)

val LocalZColors = staticCompositionLocalOf { lightZ }
/** True when the user turned animations off (Settings › Accessibility › Remove animations, or scale 0). */
val LocalReduceMotion = staticCompositionLocalOf { false }

private val lightZ = ZColors(
    dark = false, bg = Brand.Cream, ink = Brand.Ink, muted = Brand.Ink.copy(alpha = 0.62f),
    glass = Color.White.copy(alpha = 0.55f), glassStroke = Color.White.copy(alpha = 0.85f),
    card = Brand.Ink, cardInk = Brand.Cream,
)
private val darkZ = ZColors(
    dark = true, bg = Brand.Dark, ink = Brand.Cream, muted = Brand.Cream.copy(alpha = 0.6f),
    glass = Color(0xFF1C1B18).copy(alpha = 0.55f), glassStroke = Color.White.copy(alpha = 0.10f),
    card = Color(0xFF1E1C16), cardInk = Brand.Cream,
)

@OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)
private fun variable(res: Int, w: Int) = Font(res, FontWeight(w), variationSettings = FontVariation.Settings(FontVariation.weight(w)))

val Onest = FontFamily(variable(R.font.onest, 600), variable(R.font.onest, 700), variable(R.font.onest, 800))
val Golos = FontFamily(variable(R.font.golos, 400), variable(R.font.golos, 500), variable(R.font.golos, 600))
val Mono = FontFamily(variable(R.font.jetbrains_mono, 500), variable(R.font.jetbrains_mono, 700))

private fun typography(): Typography {
    val base = Typography()
    fun TextStyle.h(size: Int, lh: Int, w: Int = 800) = copy(fontFamily = Onest, fontWeight = FontWeight(w), fontSize = size.sp, lineHeight = lh.sp, letterSpacing = (-0.02 * size).sp)
    fun TextStyle.b() = copy(fontFamily = Golos)
    return base.copy(
        displayLarge = base.displayLarge.h(56, 56),
        displayMedium = base.displayMedium.h(44, 46),
        displaySmall = base.displaySmall.h(34, 38),
        headlineLarge = base.headlineLarge.h(30, 34),
        headlineMedium = base.headlineMedium.h(26, 30),
        headlineSmall = base.headlineSmall.h(22, 26),
        titleLarge = base.titleLarge.h(20, 24, 700),
        titleMedium = base.titleMedium.copy(fontFamily = Golos, fontWeight = FontWeight.SemiBold),
        titleSmall = base.titleSmall.copy(fontFamily = Golos, fontWeight = FontWeight.SemiBold),
        bodyLarge = base.bodyLarge.b(), bodyMedium = base.bodyMedium.b(), bodySmall = base.bodySmall.b(),
        labelLarge = base.labelLarge.copy(fontFamily = Golos, fontWeight = FontWeight.SemiBold, fontSize = 16.sp),
        labelMedium = base.labelMedium.b(), labelSmall = base.labelSmall.b(),
    )
}

@Composable
fun ZPassTheme(content: @Composable () -> Unit) {
    val dark = isSystemInDarkTheme()
    val ctx = LocalContext.current
    val reduce = remember {
        val scale = Settings.Global.getFloat(ctx.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f)
        scale == 0f
    }
    val scheme = if (dark) darkColorScheme(
        primary = Brand.Yellow, onPrimary = Brand.Ink, secondary = Brand.Yellow, background = Brand.Dark, onBackground = Brand.Cream,
        surface = Color(0xFF181715), onSurface = Brand.Cream, surfaceVariant = Color(0xFF24221D), onSurfaceVariant = Brand.Cream.copy(alpha = .7f),
        error = Brand.Red, outline = Color.White.copy(alpha = .14f),
    ) else lightColorScheme(
        primary = Brand.Ink, onPrimary = Brand.Cream, secondary = Brand.Yellow, background = Brand.Cream, onBackground = Brand.Ink,
        surface = Color.White, onSurface = Brand.Ink, surfaceVariant = Color(0xFFF1ECDF), onSurfaceVariant = Brand.Ink.copy(alpha = .7f),
        error = Brand.Red, outline = Brand.Ink.copy(alpha = .12f),
    )
    CompositionLocalProvider(LocalZColors provides if (dark) darkZ else lightZ, LocalReduceMotion provides reduce) {
        MaterialTheme(colorScheme = scheme, typography = typography(), content = content)
    }
}
