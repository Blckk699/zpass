package kz.systm.zpass.nativeapp.ui.screens

import android.Manifest
import android.content.pm.PackageManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ContentPaste
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import kz.systm.zpass.nativeapp.ui.Link
import kz.systm.zpass.nativeapp.ui.components.TopBar
import kz.systm.zpass.nativeapp.ui.components.ZButton
import kz.systm.zpass.nativeapp.ui.fx.Haptics
import kz.systm.zpass.nativeapp.ui.parseLink
import kz.systm.zpass.nativeapp.ui.pasteText
import kz.systm.zpass.nativeapp.ui.theme.Brand
import kz.systm.zpass.nativeapp.ui.theme.LocalReduceMotion
import java.util.concurrent.Executors

@Composable
fun ScanScreen(onBack: () -> Unit, onLink: (Link) -> Unit) {
    val ctx = LocalContext.current
    var granted by remember { mutableStateOf(ContextCompat.checkSelfPermission(ctx, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted = it }
    LaunchedEffect(Unit) { if (!granted) launcher.launch(Manifest.permission.CAMERA) }
    var handled by remember { mutableStateOf(false) }
    var hint by remember { mutableStateOf<String?>(null) }

    fun found(text: String) {
        if (handled) return
        when (val l = parseLink(text)) {
            null -> hint = "Это не код ZPass"
            else -> { handled = true; Haptics.tick(ctx); onLink(l) }
        }
    }

    Box(Modifier.fillMaxSize().background(Color.Black)) {
        if (granted) CameraPreview(onCode = ::found)
        else Column(Modifier.fillMaxSize().padding(32.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
            Text("Нужен доступ к камере, чтобы считать QR контролёра.", color = Color.White, style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
            ZButton("Разрешить камеру", { launcher.launch(Manifest.permission.CAMERA) }, Modifier.padding(top = 20.dp))
        }
        ScanOverlay()
        TopBar("Вход по QR", onBack, tint = Color.White, scrim = Color.Black)
        Column(
            Modifier.align(Alignment.BottomCenter).windowInsetsPadding(WindowInsets.navigationBars).padding(24.dp).fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text(hint ?: "Наведи камеру на QR-код у входа", color = Color.White, style = MaterialTheme.typography.titleMedium, textAlign = TextAlign.Center)
            ZButton("Вставить ссылку", { found(pasteText(ctx)) }, icon = Icons.Rounded.ContentPaste, primary = false, content = Color.White, container = Color.White.copy(alpha = .14f), height = 50.dp)
        }
    }
}

@androidx.annotation.OptIn(androidx.camera.core.ExperimentalGetImage::class)
@Composable
private fun CameraPreview(onCode: (String) -> Unit) {
    val ctx = LocalContext.current
    val owner = LocalLifecycleOwner.current
    val executor = remember { Executors.newSingleThreadExecutor() }
    val scanner = remember { BarcodeScanning.getClient(BarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_QR_CODE).build()) }
    DisposableEffect(Unit) { onDispose { executor.shutdown(); scanner.close() } }
    AndroidView(factory = { c ->
        PreviewView(c).apply {
            scaleType = PreviewView.ScaleType.FILL_CENTER
            val future = ProcessCameraProvider.getInstance(c)
            future.addListener({
                val provider = future.get()
                val preview = Preview.Builder().build().also { it.surfaceProvider = surfaceProvider }
                val analysis = ImageAnalysis.Builder().setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST).build()
                analysis.setAnalyzer(executor) { proxy ->
                    val img = proxy.image
                    if (img == null) { proxy.close(); return@setAnalyzer }
                    scanner.process(InputImage.fromMediaImage(img, proxy.imageInfo.rotationDegrees))
                        .addOnSuccessListener { codes -> codes.firstNotNullOfOrNull { it.rawValue }?.let { v -> post { onCode(v) } } }
                        .addOnCompleteListener { proxy.close() }
                }
                runCatching {
                    provider.unbindAll()
                    provider.bindToLifecycle(owner, CameraSelector.DEFAULT_BACK_CAMERA, preview, analysis)
                }
            }, ContextCompat.getMainExecutor(ctx))
        }
    }, modifier = Modifier.fillMaxSize())
}

@Composable
private fun ScanOverlay() {
    val reduce = LocalReduceMotion.current
    val t by rememberInfiniteTransition(label = "scan").animateFloat(0f, 1f, infiniteRepeatable(tween(1800), RepeatMode.Reverse), label = "line")
    Canvas(Modifier.fillMaxSize().graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }) {
        val side = size.width * 0.72f
        val tl = Offset((size.width - side) / 2, size.height * 0.42f - side / 2)
        val r = CornerRadius(36.dp.toPx())
        drawRect(Color.Black.copy(alpha = .55f))
        drawRoundRect(Color.Transparent, tl, Size(side, side), r, blendMode = BlendMode.Clear)
        // Corner brackets.
        val l = 42.dp.toPx(); val w = 5.dp.toPx(); val rr = 36.dp.toPx()
        val corners = listOf(tl, Offset(tl.x + side, tl.y), Offset(tl.x, tl.y + side), Offset(tl.x + side, tl.y + side))
        corners.forEachIndexed { i, c ->
            val sx = if (i % 2 == 0) 1 else -1; val sy = if (i < 2) 1 else -1
            drawLine(Brand.Yellow, Offset(c.x + sx * rr * .5f, c.y), Offset(c.x + sx * l, c.y), w, StrokeCap.Round)
            drawLine(Brand.Yellow, Offset(c.x, c.y + sy * rr * .5f), Offset(c.x, c.y + sy * l), w, StrokeCap.Round)
            drawArc(Brand.Yellow, when (i) { 0 -> 180f; 1 -> 270f; 2 -> 90f; else -> 0f }, 90f, false,
                Offset(if (sx == 1) c.x else c.x - rr, if (sy == 1) c.y else c.y - rr), Size(rr, rr), style = Stroke(w, cap = StrokeCap.Round))
        }
        if (!reduce) {
            val y = tl.y + 24.dp.toPx() + (side - 48.dp.toPx()) * t
            drawRect(Brush.verticalGradient(listOf(Color.Transparent, Brand.Yellow.copy(alpha = .35f), Color.Transparent), y - 30.dp.toPx(), y + 2.dp.toPx()), Offset(tl.x + 20.dp.toPx(), y - 30.dp.toPx()), Size(side - 40.dp.toPx(), 32.dp.toPx()))
            drawLine(Brand.Yellow, Offset(tl.x + 20.dp.toPx(), y), Offset(tl.x + side - 20.dp.toPx(), y), 2.dp.toPx(), StrokeCap.Round)
        }
    }
}

