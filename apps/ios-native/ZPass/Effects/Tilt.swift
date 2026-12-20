// Device tilt for the foil. CoreMotion where there is a gyro; elsewhere (Simulator) a slow automatic sway,
// so the foil still reads as foil. Reduce Motion freezes it at a flattering angle.
import CoreMotion
import SwiftUI

@Observable
final class TiltMotion {
    /// Roughly -1...1 on each axis.
    private(set) var tilt: CGPoint = .zero
    private(set) var hasSensor = false

    @ObservationIgnored private let manager = CMMotionManager()
    @ObservationIgnored private var users = 0
    @ObservationIgnored private var reference: CMAttitude?

    func start() {
        users += 1
        guard users == 1, manager.isDeviceMotionAvailable else { return }
        hasSensor = true
        manager.deviceMotionUpdateInterval = 1 / 60
        manager.startDeviceMotionUpdates(to: .main) { [weak self] motion, _ in
            guard let self, let motion else { return }
            if self.reference == nil { self.reference = motion.attitude.copy() as? CMAttitude }
            let attitude = motion.attitude
            if let ref = self.reference { attitude.multiply(byInverseOf: ref) }
            let target = CGPoint(x: max(-1, min(1, attitude.roll / 0.6)), y: max(-1, min(1, attitude.pitch / 0.6)))
            // Low-pass, so the sheen glides instead of jittering.
            self.tilt = CGPoint(x: self.tilt.x + (target.x - self.tilt.x) * 0.15,
                                y: self.tilt.y + (target.y - self.tilt.y) * 0.15)
        }
    }

    func stop() {
        users = max(0, users - 1)
        guard users == 0 else { return }
        manager.stopDeviceMotionUpdates()
        reference = nil
        hasSensor = false   // back to the slow sway until a screen asks for the gyro again
    }

    /// Re-centre on the current pose (e.g. when a card opens).
    func recenter() { reference = nil }
}

/// Holographic foil over any view: follows the device, or sways slowly without a gyro.
struct HoloFoil: ViewModifier {
    var strength: Double = 1
    var extra: CGPoint = .zero
    @Environment(TiltMotion.self) private var motion
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        TimelineView(.animation(minimumInterval: 1 / 60, paused: reduceMotion || motion.hasSensor)) { ctx in
            let tilt = currentTilt(ctx.date)
            #if ZPASS_METAL
            content.visualEffect { [strength] effect, proxy in
                effect.colorEffect(ShaderLibrary.holoFoil(
                    .float2(proxy.size), .float2(Float(tilt.x), Float(tilt.y)), .float(Float(strength))))
            }
            #else
            content.overlay { FoilLayer(tilt: tilt, strength: strength).allowsHitTesting(false) }
            #endif
        }
    }

    private func currentTilt(_ date: Date) -> CGPoint {
        if reduceMotion { return CGPoint(x: 0.25, y: -0.1) }
        if motion.hasSensor { return CGPoint(x: motion.tilt.x + extra.x, y: motion.tilt.y + extra.y) }
        let t = date.timeIntervalSinceReferenceDate
        return CGPoint(x: sin(t * 0.6) * 0.8 + extra.x, y: cos(t * 0.45) * 0.4 + extra.y)
    }
}

extension View {
    func holoFoil(strength: Double = 1, extra: CGPoint = .zero) -> some View {
        modifier(HoloFoil(strength: strength, extra: extra))
    }
}

/// Foil without Metal: a rainbow band and a specular streak that slide across with the tilt,
/// blended onto whatever is underneath. The caller clips it to the card's shape.
struct FoilLayer: View {
    let tilt: CGPoint
    var strength: Double = 1

    private static let rainbow: [Color] = [
        .clear, Color(hue: 0.0, saturation: 0.7, brightness: 1), Color(hue: 0.13, saturation: 0.8, brightness: 1),
        Color(hue: 0.33, saturation: 0.6, brightness: 1), Color(hue: 0.55, saturation: 0.7, brightness: 1),
        Color(hue: 0.75, saturation: 0.6, brightness: 1), Color(hue: 0.92, saturation: 0.6, brightness: 1), .clear,
    ]

    var body: some View {
        GeometryReader { geo in
            let w = geo.size.width, h = geo.size.height
            ZStack {
                LinearGradient(colors: Self.rainbow + Self.rainbow.dropFirst(), startPoint: .topLeading, endPoint: .bottomTrailing)
                    .frame(width: w * 2.0, height: h * 2.0)
                    .offset(x: CGFloat(tilt.x) * w * 0.55, y: CGFloat(tilt.y) * h * 0.45)
                    .blendMode(.screen)
                    .opacity(0.13 * strength)
                LinearGradient(stops: [
                    .init(color: .clear, location: 0.38),
                    .init(color: .white.opacity(0.22), location: 0.5),
                    .init(color: .clear, location: 0.62),
                ], startPoint: .topLeading, endPoint: .bottomTrailing)
                    .frame(width: w * 2.2, height: h * 2.2)
                    .offset(x: -CGFloat(tilt.x) * w * 0.7, y: CGFloat(tilt.y) * h * 0.4)
                    .blendMode(.plusLighter)
                    .opacity(strength)
            }
            .frame(width: w, height: h)
            .clipped()
        }
        .accessibilityHidden(true)
    }
}
