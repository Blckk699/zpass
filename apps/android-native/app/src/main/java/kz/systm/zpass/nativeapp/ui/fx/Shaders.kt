package kz.systm.zpass.nativeapp.ui.fx

/** AGSL sources (API 33+). Each has a Canvas fallback in the composable that uses it. */
object Shaders {
    const val MESH = """
uniform float2 size;
uniform float t;
uniform float4 bg;
uniform float4 c1;
uniform float4 c2;
uniform float4 c3;

float hash(float2 p) { return fract(sin(dot(p, float2(12.9898, 78.233))) * 43758.5453); }

half4 main(float2 fc) {
    float2 uv = fc / size;
    float asp = size.x / size.y;
    float2 p = float2(uv.x * asp, uv.y);
    p += 0.035 * float2(sin(p.y * 5.0 + t * 0.55), cos(p.x * 4.0 + t * 0.45));
    float2 a = float2((0.15 + 0.22 * sin(t * 0.31)) * asp, 0.12 + 0.10 * cos(t * 0.27));
    float2 b = float2((0.90 + 0.12 * cos(t * 0.23)) * asp, 0.38 + 0.16 * sin(t * 0.19));
    float2 c = float2((0.35 + 0.28 * sin(t * 0.17 + 1.3)) * asp, 0.92 + 0.08 * cos(t * 0.29));
    float wa = exp(-pow(distance(p, a) / 0.55, 2.0));
    float wb = exp(-pow(distance(p, b) / 0.45, 2.0));
    float wc = exp(-pow(distance(p, c) / 0.60, 2.0));
    float3 col = bg.rgb;
    col = mix(col, c1.rgb, wa * c1.a);
    col = mix(col, c2.rgb, wb * c2.a);
    col = mix(col, c3.rgb, wc * c3.a);
    col += (hash(fc + fract(t * 0.37)) - 0.5) * 0.03;
    return half4(half3(col), 1.0);
}
"""

    const val FOIL = """
uniform float2 size;
uniform float2 tilt;
uniform float t;
uniform float strength;

half3 hue(float h) {
    float3 k = abs(fract(h + float3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0;
    return half3(clamp(k, 0.0, 1.0));
}

half4 main(float2 fc) {
    float2 uv = fc / size;
    float d = uv.x * 0.9 + uv.y * 0.45;
    float h = fract(d * 1.2 + tilt.x * 0.9 + tilt.y * 0.6 + t * 0.015);
    half3 rainbow = hue(h);
    float band = uv.x - uv.y * 0.45 - (0.45 + tilt.x * 0.8 - tilt.y * 0.3);
    float s = exp(-band * band * 14.0);
    float lines = 0.5 + 0.5 * sin((uv.x * 0.7 + uv.y) * 260.0 + tilt.y * 25.0);
    float edge = smoothstep(0.0, 0.5, 1.0 - abs(uv.y - 0.5) * 2.0);
    float a = (0.035 + 0.28 * s) * (0.8 + 0.2 * lines) * (0.7 + 0.3 * edge) * strength;
    half3 col = mix(rainbow, half3(1.0), s * 0.55);
    return half4(col * a, a);
}
"""
}
