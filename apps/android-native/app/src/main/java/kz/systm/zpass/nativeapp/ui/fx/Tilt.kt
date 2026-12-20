package kz.systm.zpass.nativeapp.ui.fx

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.LocalContext
import kz.systm.zpass.nativeapp.ui.theme.LocalReduceMotion

/**
 * Device tilt from the game rotation vector, relative to how the phone was held when the screen opened.
 * x = roll, y = pitch, both roughly -1..1 (±30°). Low-pass filtered so the foil glides rather than jitters.
 */
@Composable
fun rememberTilt(): State<Offset> {
    val ctx = LocalContext.current
    val reduce = LocalReduceMotion.current
    val state = remember { mutableStateOf(Offset.Zero) }
    DisposableEffect(reduce) {
        val sm = ctx.getSystemService(Context.SENSOR_SERVICE) as SensorManager
        val sensor = sm.getDefaultSensor(Sensor.TYPE_GAME_ROTATION_VECTOR) ?: sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
        if (reduce || sensor == null) return@DisposableEffect onDispose { }
        val rot = FloatArray(9)
        val ori = FloatArray(3)
        var base: FloatArray? = null
        var fx = 0f
        var fy = 0f
        val l = object : SensorEventListener {
            override fun onSensorChanged(e: SensorEvent) {
                SensorManager.getRotationMatrixFromVector(rot, e.values)
                SensorManager.getOrientation(rot, ori)
                val b = base ?: ori.copyOf().also { base = it }
                val roll = ((ori[2] - b[2]) / 0.52f).coerceIn(-1f, 1f)
                val pitch = ((ori[1] - b[1]) / 0.52f).coerceIn(-1f, 1f)
                fx += (roll - fx) * 0.15f
                fy += (pitch - fy) * 0.15f
                state.value = Offset(fx, fy)
            }
            override fun onAccuracyChanged(s: Sensor?, a: Int) = Unit
        }
        sm.registerListener(l, sensor, SensorManager.SENSOR_DELAY_GAME)
        onDispose { sm.unregisterListener(l) }
    }
    return state
}
