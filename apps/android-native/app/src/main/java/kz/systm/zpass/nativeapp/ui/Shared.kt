package kz.systm.zpass.nativeapp.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import androidx.compose.animation.AnimatedVisibilityScope
import androidx.compose.animation.BoundsTransform
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionScope
import androidx.compose.animation.core.spring
import androidx.compose.runtime.Composable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.ui.Modifier
import kz.systm.zpass.nativeapp.ui.theme.LocalReduceMotion

@OptIn(ExperimentalSharedTransitionApi::class)
val LocalSharedScope = compositionLocalOf<SharedTransitionScope?> { null }
val LocalNavScope = compositionLocalOf<AnimatedVisibilityScope?> { null }

/** Card ↔ pass morph between Home and the pass screen. */
@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
fun Modifier.sharedCard(key: String): Modifier {
    val shared = LocalSharedScope.current ?: return this
    val nav = LocalNavScope.current ?: return this
    if (LocalReduceMotion.current) return this
    return with(shared) {
        this@sharedCard.sharedBounds(
            rememberSharedContentState(key), nav,
            boundsTransform = BoundsTransform { _, _ -> spring(dampingRatio = 0.82f, stiffness = 320f) },
        )
    }
}

fun copy(ctx: Context, label: String, text: String) {
    val cm = ctx.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    cm.setPrimaryClip(ClipData.newPlainText(label, text))
}

fun pasteText(ctx: Context): String {
    val cm = ctx.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
    return cm.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(ctx)?.toString().orEmpty()
}

/** Pulls an event slug, challenge id or backup link out of anything pasted or scanned. */
sealed interface Link {
    data class Event(val slug: String) : Link
    data class Challenge(val id: String) : Link
    data class Backup(val url: String) : Link
}

fun parseLink(raw: String): Link? {
    val s = raw.trim()
    Regex("/p/[0-9a-fA-F]{32}/?#.*k=").find(s)?.let { return Link.Backup(s) }
    Regex("(?:^|/|zpass://)c/([A-Za-z0-9_-]{6,})").find(s)?.let { return Link.Challenge(it.groupValues[1]) }
    Regex("(?:^|/|zpass://)o/([^/?#\\s]+)").find(s)?.let { return Link.Event(java.net.URLDecoder.decode(it.groupValues[1], "UTF-8")) }
    if (Regex("^[a-z0-9-]{3,64}$").matches(s)) return Link.Event(s)
    return null
}
