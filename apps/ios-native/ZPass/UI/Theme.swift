// Brand: Zcash yellow on ink and cream. Headlines are heavy and tight (Onest 800 on the web), numbers are mono.
import SwiftUI

extension Color {
    init(hex: UInt32, opacity: Double = 1) {
        self.init(.sRGB,
                  red: Double((hex >> 16) & 0xFF) / 255,
                  green: Double((hex >> 8) & 0xFF) / 255,
                  blue: Double(hex & 0xFF) / 255,
                  opacity: opacity)
    }

    static let zYellow = Color(hex: 0xF4B728)
    static let zYellowDeep = Color(hex: 0xE09A0B)
    static let zInk = Color(hex: 0x17150F)
    static let zCream = Color(hex: 0xFAF7EF)
    static let zPaper = Color(hex: 0xFCFCFA)
    static let zNight = Color(hex: 0x0F0F0E)
    static let zAdmit = Color(hex: 0x12693C)
    static let zDeny = Color(hex: 0xB3261E)

    /// Ink on cream in light mode, cream on night in dark mode.
    static let zText = Color(light: .zInk, dark: .zCream)
    static let zBackground = Color(light: .zCream, dark: .zNight)

    init(light: Color, dark: Color) {
        self.init(uiColor: UIColor { $0.userInterfaceStyle == .dark ? UIColor(dark) : UIColor(light) })
    }
}

extension Font {
    static func display(_ size: CGFloat) -> Font { .system(size: size, weight: .heavy, design: .default) }
    static func headline(_ size: CGFloat) -> Font { .system(size: size, weight: .bold, design: .default) }
    static func mono(_ size: CGFloat, weight: Font.Weight = .medium) -> Font { .system(size: size, weight: weight, design: .monospaced) }
}

/// Pass number: four groups of four hex, the last one loud.
struct PassNumber: View {
    let fingerprint: String
    var size: CGFloat = 20
    var quiet: Color = .secondary
    var loud: Color = .zYellow

    var body: some View {
        let groups = PassProtocol.groups(fingerprint)
        HStack(spacing: size * 0.45) {
            ForEach(Array(groups.enumerated()), id: \.offset) { i, g in
                Text(g)
                    .font(.mono(size, weight: i == groups.count - 1 ? .bold : .medium))
                    .foregroundStyle(i == groups.count - 1 ? loud : quiet)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Номер пропуска \(groups.joined(separator: " "))")
    }
}

// MARK: - Animated brand mesh

/// Slow-drifting mesh in brand colours behind every screen. Static when Reduce Motion is on.
struct BrandBackground: View {
    var intensity: Double = 1
    @Environment(\.colorScheme) private var scheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 30, paused: reduceMotion)) { ctx in
            let t = reduceMotion ? 0 : ctx.date.timeIntervalSinceReferenceDate
            MeshGradient(width: 3, height: 3, points: points(t), colors: colors)
        }
        .ignoresSafeArea()
    }

    private func points(_ t: Double) -> [SIMD2<Float>] {
        func w(_ base: Float, _ amp: Float, _ speed: Double, _ phase: Double) -> Float {
            base + amp * Float(sin(t * speed + phase))
        }
        return [
            [0, 0], [w(0.5, 0.15, 0.21, 0), 0], [1, 0],
            [0, w(0.45, 0.12, 0.17, 1)], [w(0.55, 0.14, 0.23, 2), w(0.42, 0.12, 0.19, 3)], [1, w(0.55, 0.12, 0.15, 4)],
            [0, 1], [w(0.45, 0.18, 0.13, 5), 1], [1, 1],
        ]
    }

    private var colors: [Color] {
        // Opaque stops only: translucent mesh colours turn grey over the window.
        let k = min(1, intensity - 1)  // 0 normally, up to 1 for celebratory screens
        if scheme == .dark {
            return [
                .zNight, Color(hex: 0x2A2210), .zNight,
                Color(hex: 0x1C1A14), k > 0 ? Color(hex: 0x4A3A0E) : Color(hex: 0x3A2E0C), Color(hex: 0x14120D),
                .zNight, Color(hex: 0x231C0C), .zNight,
            ]
        }
        return [
            .zCream, k > 0 ? Color(hex: 0xF9D872) : Color(hex: 0xFBE6A6), .zPaper,
            .zPaper, Color(hex: 0xFCEFC8), .zCream,
            Color(hex: 0xF8E4AE), .zCream, Color(hex: 0xFBEBC0),
        ]
    }
}

// MARK: - Liquid Glass where available, material elsewhere

extension View {
    @ViewBuilder
    func glassCard(cornerRadius: CGFloat = 24, tint: Color? = nil, interactive: Bool = false) -> some View {
        if #available(iOS 26.0, *) {
            self.glassEffect(
                interactive ? Glass.regular.tint(tint).interactive() : Glass.regular.tint(tint),
                in: .rect(cornerRadius: cornerRadius))
        } else {
            self.background(.ultraThinMaterial, in: .rect(cornerRadius: cornerRadius))
                .overlay(RoundedRectangle(cornerRadius: cornerRadius).strokeBorder(.white.opacity(0.25), lineWidth: 0.5))
        }
    }

    @ViewBuilder
    func glassCapsule(tint: Color? = nil) -> some View {
        if #available(iOS 26.0, *) {
            self.glassEffect(Glass.regular.tint(tint).interactive(), in: .capsule)
        } else {
            self.background(.ultraThinMaterial, in: .capsule)
        }
    }
}

/// Big yellow primary action. Press feedback is instant (scale on touch-down).
struct PrimaryButtonStyle: ButtonStyle {
    var tint: Color = .zYellow
    var foreground: Color = .zInk
    @Environment(\.isEnabled) private var enabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline(17))
            .foregroundStyle(foreground)
            .frame(maxWidth: .infinity, minHeight: 56)
            .background {
                Capsule().fill(tint.gradient)
                    .overlay(Capsule().strokeBorder(.white.opacity(0.35), lineWidth: 0.5).blendMode(.plusLighter))
                    .shadow(color: tint.opacity(enabled ? 0.45 : 0), radius: configuration.isPressed ? 6 : 16, y: configuration.isPressed ? 2 : 8)
            }
            .opacity(enabled ? 1 : 0.5)
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.spring(response: 0.25, dampingFraction: 1), value: configuration.isPressed)
    }
}

struct SecondaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline(16))
            .foregroundStyle(Color.zText)
            .frame(maxWidth: .infinity, minHeight: 50)
            .glassCapsule()
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.spring(response: 0.25, dampingFraction: 1), value: configuration.isPressed)
    }
}

/// Small uppercase-ish tag, as on the web ("Событие").
struct Tag: View {
    let text: String
    var tint: Color = .zYellow
    var body: some View {
        Text(text)
            .font(.system(size: 12, weight: .bold))
            .textCase(.uppercase)
            .kerning(0.6)
            .padding(.horizontal, 10).padding(.vertical, 5)
            .foregroundStyle(Color.zInk)
            .background(tint, in: .capsule)
    }
}

/// Shimmer glint, used on "waiting" text. Off with Reduce Motion.
struct Shimmer: ViewModifier {
    var period: Double = 2.4
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    func body(content: Content) -> some View {
        if reduceMotion {
            content
        } else {
            TimelineView(.animation) { ctx in
                let t = ctx.date.timeIntervalSinceReferenceDate
                #if ZPASS_METAL
                content.visualEffect { effect, proxy in
                    effect.colorEffect(ShaderLibrary.shimmer(.float2(proxy.size), .float(t), .float(period)))
                }
                #else
                let phase = (t / period).truncatingRemainder(dividingBy: 1) * 2.2 - 0.6
                content.overlay {
                    GeometryReader { geo in
                        LinearGradient(colors: [.clear, .white.opacity(0.5), .clear], startPoint: .leading, endPoint: .trailing)
                            .frame(width: geo.size.width * 0.35)
                            .offset(x: geo.size.width * phase)
                            .blendMode(.plusLighter)
                    }
                    .mask(content)
                    .allowsHitTesting(false)
                }
                #endif
            }
        }
    }
}

extension View {
    func shimmer(period: Double = 2.4) -> some View { modifier(Shimmer(period: period)) }
}
