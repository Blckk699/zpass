package kz.systm.zpass.nativeapp.ui.fx

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

object Haptics {
    private fun vibrator(ctx: Context): Vibrator? = if (Build.VERSION.SDK_INT >= 31)
        (ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
    else @Suppress("DEPRECATION") (ctx.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator)

    private fun play(ctx: Context, effect: VibrationEffect) = runCatching { vibrator(ctx)?.vibrate(effect) }

    fun tick(ctx: Context) = play(ctx, if (Build.VERSION.SDK_INT >= 29) VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK) else VibrationEffect.createOneShot(12, 120))

    fun success(ctx: Context) {
        val v = vibrator(ctx) ?: return
        if (Build.VERSION.SDK_INT >= 31 && v.areAllPrimitivesSupported(VibrationEffect.Composition.PRIMITIVE_CLICK, VibrationEffect.Composition.PRIMITIVE_THUD)) {
            play(ctx, VibrationEffect.startComposition()
                .addPrimitive(VibrationEffect.Composition.PRIMITIVE_CLICK, 0.7f)
                .addPrimitive(VibrationEffect.Composition.PRIMITIVE_CLICK, 1f, 80)
                .addPrimitive(VibrationEffect.Composition.PRIMITIVE_THUD, 0.6f, 120)
                .compose())
        } else play(ctx, VibrationEffect.createWaveform(longArrayOf(0, 30, 70, 40, 90, 60), -1))
    }

    fun error(ctx: Context) = play(ctx, VibrationEffect.createWaveform(longArrayOf(0, 80, 60, 80, 60, 160), -1))
}
