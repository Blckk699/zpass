package kz.systm.zpass.nativeapp.ui

import android.net.Uri
import androidx.compose.animation.AnimatedContentTransitionScope
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionLayout
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.IntOffset
import androidx.navigation.NavGraphBuilder
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import kotlinx.coroutines.flow.Flow
import kz.systm.zpass.nativeapp.BuildConfig
import kz.systm.zpass.nativeapp.data.PassStore
import kz.systm.zpass.nativeapp.ui.screens.CheckinScreen
import kz.systm.zpass.nativeapp.ui.screens.HomeScreen
import kz.systm.zpass.nativeapp.ui.screens.ImportScreen
import kz.systm.zpass.nativeapp.ui.screens.OfferScreen
import kz.systm.zpass.nativeapp.ui.screens.PassScreen
import kz.systm.zpass.nativeapp.ui.screens.PayScreen
import kz.systm.zpass.nativeapp.ui.screens.ScanScreen
import kz.systm.zpass.nativeapp.ui.theme.LocalReduceMotion

private fun enc(s: String) = Uri.encode(s)

fun NavHostController.open(link: Link) = when (link) {
    is Link.Event -> navigate("offer/${enc(link.slug)}") { launchSingleTop = true }
    is Link.Challenge -> navigate("checkin/${enc(link.id)}") { launchSingleTop = true }
    is Link.Backup -> navigate("import?link=${enc(link.url)}") { launchSingleTop = true }
}

@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
fun ZPassApp(links: Flow<String>) {
    val nav = rememberNavController()
    val ctx = LocalContext.current
    val store = remember { PassStore.get(ctx) }
    val reduce = LocalReduceMotion.current
    LaunchedEffect(Unit) {
        links.collect { raw ->
            if (BuildConfig.DEBUG && raw == "zpass://preview-pay") {
                store.passes.value.firstOrNull()?.let { nav.navigate("pay/${it.orderId}?preview=true") }
            } else parseLink(raw)?.let { nav.open(it) }
        }
    }

    val slide = spring<IntOffset>(dampingRatio = 0.9f, stiffness = 420f)
    SharedTransitionLayout {
        CompositionLocalProvider(LocalSharedScope provides this) {
            NavHost(
                nav, startDestination = "home",
                enterTransition = { if (reduce) fadeIn(tween(0)) else slideIntoContainer(AnimatedContentTransitionScope.SlideDirection.Start, slide) + fadeIn() },
                exitTransition = { if (reduce) fadeOut(tween(0)) else scaleOut(targetScale = .94f) + fadeOut(tween(250)) },
                popEnterTransition = { if (reduce) fadeIn(tween(0)) else scaleIn(initialScale = .94f) + fadeIn(tween(250)) },
                popExitTransition = { if (reduce) fadeOut(tween(0)) else slideOutOfContainer(AnimatedContentTransitionScope.SlideDirection.End, slide) + fadeOut() },
            ) {
                screen("home") {
                    val passes by store.passes.collectAsState()
                    HomeScreen(passes, onOpenPass = { nav.navigate("pass/$it") }, onLink = { nav.open(it) }, onScan = { nav.navigate("scan") })
                }
                screen("offer/{slug}", "slug") { a ->
                    OfferScreen(a.getValue("slug"), onBack = { nav.popBackStack() }, onOrdered = { id ->
                        nav.navigate("pay/$id") { popUpTo("home") }
                    })
                }
                composable(
                    "pay/{orderId}?preview={preview}",
                    arguments = listOf(navArgument("orderId") { type = NavType.StringType }, navArgument("preview") { type = NavType.BoolType; defaultValue = false }),
                ) { e ->
                  CompositionLocalProvider(LocalNavScope provides this) {
                    val id = e.arguments?.getString("orderId").orEmpty()
                    PayScreen(id, e.arguments?.getBoolean("preview") == true, onBack = { nav.popBackStack() }, onOpenPass = { nav.navigate("pass/$it") { popUpTo("home") } },
                        onNewPrice = { offerId ->
                            val slug = if (offerId == "87ad2abebc355be0c986b2c2ea1deeac") "demo-meetup" else null
                            if (slug != null) nav.navigate("offer/$slug") { popUpTo("home") } else nav.popBackStack()
                        })
                  }
                }
                screen("pass/{orderId}", "orderId") { a ->
                    val id = a.getValue("orderId")
                    PassScreen(id, onBack = { nav.popBackStack() }, onScan = { nav.navigate("scan") }, onPay = { nav.navigate("pay/$id") })
                }
                screen("scan") {
                    ScanScreen(onBack = { nav.popBackStack() }, onLink = { l ->
                        nav.popBackStack()
                        nav.open(l)
                    })
                }
                screen("checkin/{challengeId}", "challengeId") { a ->
                    CheckinScreen(a.getValue("challengeId"), onDone = { nav.popBackStack("home", false) })
                }
                composable("import?link={link}", arguments = listOf(navArgument("link") { type = NavType.StringType; defaultValue = "" })) { e ->
                    CompositionLocalProvider(LocalNavScope provides this) {
                        ImportScreen(e.arguments?.getString("link").orEmpty(), onBack = { nav.popBackStack() },
                            onImported = { id -> nav.navigate("pass/$id") { popUpTo("home") } })
                    }
                }
            }
        }
    }
}

private fun NavGraphBuilder.screen(route: String, vararg args: String, content: @Composable (Map<String, String>) -> Unit) {
    composable(route, arguments = args.map { navArgument(it) { type = NavType.StringType } }) { e ->
        CompositionLocalProvider(LocalNavScope provides this) {
            content(args.associateWith { e.arguments?.getString(it).orEmpty() })
        }
    }
}
