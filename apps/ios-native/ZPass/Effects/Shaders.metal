// SwiftUI shader effects for ZPass: holographic foil on the pass card and the ripple when a payment lands.
#include <metal_stdlib>
#include <SwiftUI/SwiftUI_Metal.h>
using namespace metal;

static float hash21(float2 p) {
    p = fract(p * float2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

/// Iridescent foil that slides with the device tilt, plus a soft specular streak and paper grain.
/// `tilt` is roughly in -1...1 on each axis. Colours arrive premultiplied, so the result is clamped to alpha.
[[ stitchable ]] half4 holoFoil(float2 position, half4 color, float2 size, float2 tilt, float strength) {
    if (color.a < 0.001h) return color;
    float2 uv = position / max(size, float2(1.0));

    // Diagonal rainbow bands that shift as the card turns.
    float band = dot(uv - 0.5, float2(0.85, 0.55)) * 2.4 + tilt.x * 1.6 + tilt.y * 1.1;
    float3 rainbow = 0.5 + 0.5 * cos(6.28318 * (band + float3(0.0, 0.33, 0.67)));
    // Fine diffraction lines, like a real foil stamp.
    float lines = 0.5 + 0.5 * sin((uv.x * 0.7 + uv.y) * 140.0 + tilt.x * 8.0);
    rainbow = mix(rainbow, rainbow * (0.85 + 0.3 * lines), 0.6);

    // Specular streak that crosses the card against the tilt.
    float s = (uv.x * 0.9 + uv.y * 0.5) - (0.7 + tilt.x * 0.55 - tilt.y * 0.35);
    float streak = exp(-s * s * 26.0);

    float grain = (hash21(floor(position)) - 0.5) * 0.035;

    float3 c = float3(color.rgb);
    float a = float(color.a);
    float luma = dot(c / a, float3(0.299, 0.587, 0.114));
    // Foil reads strongest on dark ink, gentler on light areas so text stays legible.
    float foil = strength * mix(0.32, 0.14, luma);
    c = mix(c, (c * 0.55 + rainbow * 0.45 * a), foil);
    c += streak * strength * 0.30 * a;
    c += grain * a;
    return half4(half3(clamp(c, 0.0, a)), color.a);
}

/// Water-drop ripple (after Apple's WWDC24 sample): displaces the layer outward from `origin`, decaying in time.
[[ stitchable ]] half4 ripple(float2 position, SwiftUI::Layer layer, float2 origin, float time,
                              float amplitude, float frequency, float decay, float speed) {
    float distance = length(position - origin);
    float t = max(0.0, time - distance / speed);
    float amount = amplitude * sin(frequency * t) * exp(-decay * t);
    float2 n = distance > 0.0 ? (position - origin) / distance : float2(0.0);
    half4 color = layer.sample(position + amount * n);
    color.rgb += half3(0.25 * (amount / max(amplitude, 0.001)) * float(color.a));
    return color;
}

/// A glint that sweeps across text or a button once per `period` seconds.
[[ stitchable ]] half4 shimmer(float2 position, half4 color, float2 size, float time, float period) {
    if (color.a < 0.001h) return color;
    float phase = fract(time / period) * 2.2 - 0.6;
    float x = position.x / max(size.x, 1.0) - position.y / max(size.y, 1.0) * 0.25;
    float d = x - phase;
    float glow = exp(-d * d * 60.0) * 0.55;
    return half4(min(color.rgb + half3(glow) * color.a, color.a), color.a);
}
