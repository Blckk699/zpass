// The pass as an object: an ink ticket with a perforation, the Ticket-Z mark, the event and the pass number.
// Foil follows the device; on the full pass view the card also turns in 3D under the finger.
import SwiftUI

nonisolated struct TicketShape: Shape {
    /// Perforation position from the top, 0...1.
    var notch: CGFloat = 0.68
    var radius: CGFloat = 28
    var notchRadius: CGFloat = 14

    func path(in rect: CGRect) -> Path {
        var p = Path(roundedRect: rect, cornerRadius: radius, style: .continuous)
        let y = rect.minY + rect.height * notch
        p = p.subtracting(Path(ellipseIn: CGRect(x: rect.minX - notchRadius, y: y - notchRadius, width: notchRadius * 2, height: notchRadius * 2)))
        p = p.subtracting(Path(ellipseIn: CGRect(x: rect.maxX - notchRadius, y: y - notchRadius, width: notchRadius * 2, height: notchRadius * 2)))
        return p
    }
}

struct PassCardView: View {
    let pass: Pass
    var large = false
    var foilExtra: CGPoint = .zero

    private let notch: CGFloat = 0.68

    var body: some View {
        ZStack {
            background
            content
        }
        .aspectRatio(large ? 0.68 : 1.42, contentMode: .fit)
        .holoFoil(strength: pass.isPaid ? 1 : 0.35, extra: foilExtra)
        .clipShape(TicketShape(notch: notch, radius: large ? 32 : 28))
        .overlay(
            TicketShape(notch: notch, radius: large ? 32 : 28)
                .strokeBorderCompat(LinearGradient(colors: [.white.opacity(0.35), .white.opacity(0.04), .zYellow.opacity(0.35)],
                                                   startPoint: .topLeading, endPoint: .bottomTrailing), lineWidth: 1)
        )
        .shadow(color: .black.opacity(0.28), radius: 24, y: 14)
        .accessibilityElement(children: .combine)
    }

    private var background: some View {
        ZStack {
            Color.zInk
            MeshGradient(width: 3, height: 3, points: [
                [0, 0], [0.5, 0], [1, 0],
                [0, 0.5], [0.62, 0.38], [1, 0.5],
                [0, 1], [0.5, 1], [1, 1],
            ], colors: [
                Color(hex: 0x2A230F), .zInk, Color(hex: 0x3A2C08),
                .zInk, Color(hex: 0x1E1A10), Color.zYellow.opacity(pass.isPaid ? 0.32 : 0.12),
                .zInk, Color(hex: 0x221C0E), .zInk,
            ])
            // Big watermark of the mark, cut off at the edge.
            Image("Logo")
                .resizable()
                .scaledToFit()
                .frame(width: large ? 340 : 220)
                .opacity(0.06)
                .blendMode(.plusLighter)
                .offset(x: large ? 110 : 120, y: large ? -150 : -30)
                .rotationEffect(.degrees(-12))
        }
    }

    private var content: some View {
        GeometryReader { geo in
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 10) {
                    Image("Logo").resizable().frame(width: 30, height: 30).clipShape(.rect(cornerRadius: 8))
                    Text("ZPass").font(.headline(17)).foregroundStyle(.white)
                    Spacer()
                    StatusPill(status: pass.status)
                }
                Spacer(minLength: 8)
                VStack(alignment: .leading, spacing: 6) {
                    Text(pass.title)
                        .font(.display(large ? 40 : 26))
                        .kerning(-0.8)
                        .foregroundStyle(.white)
                        .lineLimit(large ? 4 : 2)
                        .minimumScaleFactor(0.7)
                    if let when = pass.when {
                        Label(when, systemImage: "calendar")
                            .font(.system(size: large ? 16 : 14, weight: .semibold))
                            .foregroundStyle(.white.opacity(0.72))
                    }
                    if large, let venue = pass.venue {
                        Label(venue, systemImage: "mappin.and.ellipse")
                            .font(.system(size: 16, weight: .semibold))
                            .foregroundStyle(.white.opacity(0.72))
                    }
                }
                .frame(height: geo.size.height * notch - (large ? 90 : 62), alignment: .bottom)

                Perforation()
                    .stroke(.white.opacity(0.22), style: StrokeStyle(lineWidth: 1.5, dash: [5, 6]))
                    .frame(height: 1)
                    .padding(.horizontal, -6)
                    .padding(.vertical, large ? 22 : 12)

                VStack(alignment: .leading, spacing: 4) {
                    Text(pass.isPaid ? "Номер пропуска" : "Пропуск появится после оплаты")
                        .font(.system(size: 11, weight: .semibold))
                        .textCase(.uppercase).kerning(0.6)
                        .foregroundStyle(.white.opacity(0.5))
                    PassNumber(fingerprint: pass.fingerprint, size: large ? 22 : 17, quiet: .white.opacity(0.72))
                    if large, let block = pass.blockHeight {
                        Text("блок \(block.formatted(.number.grouping(.automatic)))")
                            .font(.mono(13)).foregroundStyle(.white.opacity(0.45))
                    }
                }
                Spacer(minLength: 0)
            }
            .padding(large ? 26 : 20)
        }
    }
}

nonisolated private struct Perforation: Shape {
    func path(in rect: CGRect) -> Path {
        Path { p in
            p.move(to: CGPoint(x: rect.minX, y: rect.midY))
            p.addLine(to: CGPoint(x: rect.maxX, y: rect.midY))
        }
    }
}

struct StatusPill: View {
    let status: OrderStatus
    var body: some View {
        HStack(spacing: 6) {
            Image(systemName: icon)
                .symbolEffect(.pulse, options: .repeating, isActive: status == .awaiting || status == .seen)
            Text(label)
        }
        .font(.system(size: 12, weight: .bold))
        .padding(.horizontal, 10).padding(.vertical, 6)
        .foregroundStyle(status == .paid ? Color.zInk : .white)
        .background(status == .paid ? Color.zYellow : Color.white.opacity(0.14), in: .capsule)
    }

    private var label: String {
        switch status {
        case .paid: "Оплачено"
        case .seen: "Платёж виден"
        case .awaiting: "Ждём платёж"
        case .underpaid: "Недоплата"
        }
    }

    private var icon: String {
        switch status {
        case .paid: "checkmark.seal.fill"
        case .seen: "eye.fill"
        case .awaiting: "hourglass"
        case .underpaid: "exclamationmark.triangle.fill"
        }
    }
}

extension Shape {
    /// `strokeBorder` exists only on InsettableShape; a thin centred stroke reads the same at this size.
    func strokeBorderCompat<S: ShapeStyle>(_ style: S, lineWidth: CGFloat) -> some View {
        stroke(style, lineWidth: lineWidth)
    }
}
