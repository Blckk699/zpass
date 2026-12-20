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
            content.visualEffect { [strength] effect, proxy in
                effect.colorEffect(ShaderLibrary.holoFoil(
                    .float2(proxy.size), .float2(Float(tilt.x), Float(tilt.y)), .float(Float(strength))))
            }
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
