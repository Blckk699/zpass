// "Оплачено" moment: a ripple through the screen and a burst of brand confetti, drawn in one Canvas.
import SwiftUI

/// Ripple from `origin` every time `trigger` changes.
struct RippleEffect<T: Equatable>: ViewModifier {
    var origin: UnitPoint
    var trigger: T
    var duration: TimeInterval = 2.2
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        if reduceMotion {
            content
        } else {
            #if ZPASS_METAL
            content.keyframeAnimator(initialValue: 0.0, trigger: trigger) { [origin, duration] view, elapsed in
                view.visualEffect { effect, proxy in
                    let o = CGPoint(x: proxy.size.width * origin.x, y: proxy.size.height * origin.y)
                    return effect.layerEffect(
                        ShaderLibrary.ripple(.float2(o), .float(elapsed), .float(14), .float(16), .float(4), .float(1100)),
                        maxSampleOffset: CGSize(width: 14, height: 14),
                        isEnabled: elapsed > 0 && elapsed < duration)
                }
            } keyframes: { _ in
                MoveKeyframe(0)
                LinearKeyframe(duration, duration: duration)
            }
            #else
            // Without Metal: the object takes the hit (squash and settle) while light rings run outward from it.
            content
                .keyframeAnimator(initialValue: 1.0, trigger: trigger) { view, scale in
                    view.scaleEffect(scale)
                } keyframes: { _ in
                    KeyframeTrack {
                        SpringKeyframe(0.94, duration: 0.12)
                        SpringKeyframe(1.05, duration: 0.25, spring: .bouncy)
                        SpringKeyframe(1.0, duration: 0.6, spring: .smooth)
                    }
                }
                .overlay {
                    ZStack {
                        ForEach(0..<3, id: \.self) { i in
                            RingWave(trigger: trigger, delay: Double(i) * 0.14)
                        }
                    }
                    .allowsHitTesting(false)
                }
            #endif
        }
    }
}

private struct RingWave<T: Equatable>: View {
    let trigger: T
    let delay: Double

    var body: some View {
        Circle()
            .strokeBorder(Color.zYellow, lineWidth: 3)
            .keyframeAnimator(initialValue: RingState(), trigger: trigger) { view, s in
                view.scaleEffect(s.scale).opacity(s.opacity)
            } keyframes: { _ in
                KeyframeTrack(\.scale) {
                    MoveKeyframe(0.2)
                    LinearKeyframe(0.2, duration: delay)
                    CubicKeyframe(2.6, duration: 1.1)
                }
                KeyframeTrack(\.opacity) {
                    MoveKeyframe(0)
                    LinearKeyframe(0, duration: delay)
                    LinearKeyframe(0.9, duration: 0.08)
                    CubicKeyframe(0, duration: 1.0)
                }
            }
    }
}

private struct RingState {
    var scale = 0.2
    var opacity = 0.0
}

extension View {
    func ripple<T: Equatable>(at origin: UnitPoint = .center, trigger: T) -> some View {
        modifier(RippleEffect(origin: origin, trigger: trigger))
    }
}

/// Confetti burst. Particles are deterministic per burst (seeded), simulated in closed form: no state per frame.
struct ConfettiView: View {
    var burst: Int
    var origin: UnitPoint = .init(x: 0.5, y: 0.35)
    @State private var start: Date?
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private static let palette: [Color] = [.zYellow, .zYellowDeep, .white, Color(hex: 0xFFE08A), .zInk, Color(hex: 0x12693C)]
    private let count = 140
    private let lifetime: Double = 3.2

    var body: some View {
        TimelineView(.animation(paused: start == nil)) { ctx in
            Canvas { gc, size in
                guard let start else { return }
                let t = ctx.date.timeIntervalSince(start)
                guard t < lifetime else { return }
                var rng = SeededRandom(seed: UInt64(burst) &* 2654435761 &+ 1)
                let o = CGPoint(x: size.width * origin.x, y: size.height * origin.y)
                for i in 0..<count {
                    let angle = Double.random(in: -Double.pi * 0.95 ... -Double.pi * 0.05, using: &rng)
                    let speed = Double.random(in: 380...980, using: &rng)
                    let spin = Double.random(in: -9...9, using: &rng)
                    let w = Double.random(in: 6...11, using: &rng)
                    let h = Double.random(in: 3...6, using: &rng)
                    let drag = 1.6
                    let decay = (1 - exp(-drag * t)) / drag
                    let x = o.x + cos(angle) * speed * decay + sin(t * 3 + Double(i)) * 14
                    let y = o.y + sin(angle) * speed * decay + 520 * t * t * 0.5
                    let fade = max(0, 1 - pow(t / lifetime, 3))
                    var p = gc
                    p.opacity = fade
                    p.translateBy(x: x, y: y)
                    p.rotate(by: .radians(spin * t))
                    // Fake 3D flutter: squash on one axis.
                    p.scaleBy(x: 1, y: abs(cos(t * (4 + spin.magnitude * 0.3))) + 0.15)
                    let color = Self.palette[i % Self.palette.count]
                    let rect = CGRect(x: -w / 2, y: -h / 2, width: w, height: h)
                    if i % 5 == 0 {
                        p.fill(Path(ellipseIn: rect.insetBy(dx: 1, dy: -1)), with: .color(color))
                    } else {
                        p.fill(Path(roundedRect: rect, cornerRadius: 1.5), with: .color(color))
                    }
                }
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
        .onChange(of: burst) { _, _ in
            guard !reduceMotion else { return }
            start = .now
            Task {
                try? await Task.sleep(for: .seconds(lifetime))
                start = nil
            }
        }
    }
}

nonisolated struct SeededRandom: RandomNumberGenerator {
    var state: UInt64
    init(seed: UInt64) { state = seed == 0 ? 0x9E3779B97F4A7C15 : seed }
    mutating func next() -> UInt64 {
        state ^= state << 13
        state ^= state >> 7
        state ^= state << 17
        return state
    }
}
