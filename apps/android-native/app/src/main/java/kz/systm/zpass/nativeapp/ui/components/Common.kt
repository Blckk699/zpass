package kz.systm.zpass.nativeapp.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kz.systm.zpass.nativeapp.ui.theme.Brand
import kz.systm.zpass.nativeapp.ui.theme.LocalZColors
import kz.systm.zpass.nativeapp.ui.theme.Mono

/** Frosted panel: translucent fill, a hairline light edge on top fading out, soft rounded corners. */
fun Modifier.glass(shape: Shape = RoundedCornerShape(28.dp), dark: Boolean, fill: Color? = null): Modifier = this
    .clip(shape)
    .background(fill ?: if (dark) Color(0xFF1B1A17).copy(alpha = .62f) else Color.White.copy(alpha = .58f))
    .border(
        1.dp,
        Brush.verticalGradient(
            if (dark) listOf(Color.White.copy(alpha = .16f), Color.White.copy(alpha = .03f))
            else listOf(Color.White, Color.White.copy(alpha = .35f)),
        ),
        shape,
    )

/** Pass number as four groups of four; the last group stands out in yellow (README "PassNumber"). */
@Composable
fun PassNumber(fp: String, modifier: Modifier = Modifier, size: TextUnit = 18.sp, base: Color = LocalZColors.current.cardInk.copy(alpha = .72f), accent: Color = Brand.Yellow) {
    val g = fp.chunked(4)
    Text(
        buildAnnotatedString {
            g.forEachIndexed { i, s ->
                if (i > 0) append(" ")
                if (i == g.lastIndex) withStyle(SpanStyle(color = accent, fontWeight = androidx.compose.ui.text.font.FontWeight.Bold)) { append(s) }
                else withStyle(SpanStyle(color = base)) { append(s) }
            }
        },
        modifier = modifier,
        style = TextStyle(fontFamily = Mono, fontSize = size, letterSpacing = 0.6.sp, fontWeight = androidx.compose.ui.text.font.FontWeight.Medium),
    )
}

/** Big pill button with a springy press. */
@Composable
fun ZButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    icon: ImageVector? = null,
    primary: Boolean = true,
    enabled: Boolean = true,
    container: Color? = null,
    content: Color? = null,
    height: Dp = 58.dp,
) {
    val z = LocalZColors.current
    val src = remember { MutableInteractionSource() }
    val pressed by src.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed) 0.96f else 1f, spring(dampingRatio = 0.5f, stiffness = 600f), label = "press")
    val bg = container ?: if (primary) Brand.Yellow else (if (z.dark) Color.White.copy(alpha = .08f) else Brand.Ink.copy(alpha = .06f))
    val fg = content ?: if (primary) Brand.Ink else z.ink
    Button(
        onClick = onClick, enabled = enabled, interactionSource = src,
        modifier = modifier.height(height).graphicsLayer { scaleX = scale; scaleY = scale },
        shape = CircleShape,
        colors = ButtonDefaults.buttonColors(containerColor = bg, contentColor = fg, disabledContainerColor = bg.copy(alpha = .4f), disabledContentColor = fg.copy(alpha = .5f)),
        contentPadding = PaddingValues(horizontal = 22.dp),
        elevation = ButtonDefaults.buttonElevation(0.dp, 0.dp),
    ) {
        if (icon != null) {
            Icon(icon, null, Modifier.size(20.dp))
            Spacer(Modifier.width(10.dp))
        }
        Text(text, style = MaterialTheme.typography.labelLarge)
    }
}

@Composable
fun StatusChip(text: String, color: Color, modifier: Modifier = Modifier, onDark: Boolean = true) {
    Row(
        modifier.clip(CircleShape).background(color.copy(alpha = if (onDark) .18f else .14f)).padding(horizontal = 10.dp, vertical = 5.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Box(Modifier.size(7.dp).clip(CircleShape).background(color))
        Text(text, style = MaterialTheme.typography.labelMedium, color = color)
    }
}

@Composable
fun SectionLabel(text: String, modifier: Modifier = Modifier) {
    Text(text.uppercase(), modifier = modifier.fillMaxWidth().padding(bottom = 6.dp), style = MaterialTheme.typography.labelMedium.copy(letterSpacing = 1.2.sp), color = LocalZColors.current.muted)
}

@Composable
fun VSpace(h: Dp) = Spacer(Modifier.height(h))
