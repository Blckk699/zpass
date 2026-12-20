// Payment: the exact amount, the ZIP-321 QR, "open in wallet", a 20-minute price timer, and live status
// (Ждём платёж → Платёж виден → Оплачено). When it lands: ripple, confetti, haptics, and the pass.
import CoreImage.CIFilterBuiltins
import SwiftUI

struct PaymentView: View {
    let orderId: String
    @Environment(AppModel.self) private var model
    @Environment(\.openURL) private var openURL
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var qrShown = false
    @State private var celebrate = 0
    @State private var copiedTick = 0

    var body: some View {
        ZStack {
            BrandBackground(intensity: pass?.isPaid == true ? 1.6 : 1)
            if let pass {
                ScrollView {
                    VStack(spacing: 20) {
                        header(pass)
                        PaymentSteps(status: pass.status)
                        if pass.isPaid {
                            paid(pass)
                        } else {
                            request(pass)
                        }
                    }
                    .padding(.horizontal, 20)
                    .padding(.bottom, 40)
                }
                .scrollIndicators(.hidden)
            }
            ConfettiView(burst: celebrate).ignoresSafeArea()
        }
        .navigationBarTitleDisplayMode(.inline)
        .sensoryFeedback(.success, trigger: celebrate)
        .sensoryFeedback(.impact(weight: .light), trigger: copiedTick)
        .sensoryFeedback(trigger: pass?.status) { old, new in
            new == .seen && old == .awaiting ? .impact(flexibility: .soft) : nil
        }
        .task(id: orderId) { await poll() }
    }

    private var pass: Pass? { model.store.pass(orderId) }

    private func poll() async {
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-zpassCelebrate"), pass?.isPaid == true {
            try? await Task.sleep(for: .milliseconds(600))
            celebrate += 1
        }
        #endif
        while !Task.isCancelled {
            let before = model.store.pass(orderId)?.status
            let fresh = await model.refresh(orderId)
            if fresh?.status == .paid {
                if before != .paid {
                    // Let the card land first, so its ripple has something to ripple.
                    try? await Task.sleep(for: .milliseconds(250))
                    withAnimation(.spring(response: 0.55, dampingFraction: 0.8)) { celebrate += 1 }
                }
                return
            }
            try? await Task.sleep(for: .seconds(3))
        }
    }

    private func header(_ pass: Pass) -> some View {
        VStack(spacing: 6) {
            Text(pass.title)
                .font(.system(size: 15, weight: .semibold))
                .foregroundStyle(.secondary)
            Text(title(pass.status))
                .font(.display(36)).kerning(-1)
                .contentTransition(.interpolate)
                .animation(.spring(response: 0.4, dampingFraction: 1), value: pass.status)
            Text(lead(pass.status))
                .font(.system(size: 15))
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
                .contentTransition(.opacity)
        }
        .padding(.top, 4)
    }

    private func title(_ s: OrderStatus) -> String {
        switch s {
        case .awaiting: "Ждём платёж"
        case .seen: "Платёж виден"
        case .paid: "Оплачено"
        case .underpaid: "Недоплата"
        }
    }

    private func lead(_ s: OrderStatus) -> String {
        switch s {
        case .awaiting: "Отправь ровно эту сумму. Экран обновится сам."
        case .seen: "Ждём блок, около 30 секунд. Не закрывай экран."
        case .paid: "Пропуск сохранён на этом iPhone."
        case .underpaid: "Пропуск пока не выдан. Доплати разницу на тот же адрес."
        }
    }

    // MARK: Request

    @ViewBuilder
    private func request(_ pass: Pass) -> some View {
        VStack(spacing: 18) {
            if let zec = pass.quoteZec {
                VStack(spacing: 2) {
                    Text("Отправь ровно").font(.system(size: 13, weight: .semibold)).foregroundStyle(.secondary)
                    HStack(alignment: .firstTextBaseline, spacing: 6) {
                        Text(zec).font(.mono(34, weight: .bold))
                        Text("ZEC").font(.mono(17, weight: .semibold)).foregroundStyle(.secondary)
                    }
                    .minimumScaleFactor(0.6)
                    if let kzt = pass.amountKzt {
                        Text("\(Int(kzt).formatted()) ₸").font(.system(size: 15)).foregroundStyle(.secondary)
                    }
                }
            }

            if let uri = pass.uri {
                QRCodeView(text: uri)
                    .frame(width: 250, height: 250)
                    .padding(18)
                    .background(.white, in: .rect(cornerRadius: 28, style: .continuous))
                    .overlay(alignment: .center) {
                        Image("Logo").resizable().frame(width: 46, height: 46)
                            .clipShape(.rect(cornerRadius: 11))
                            .padding(4).background(.white, in: .rect(cornerRadius: 14))
                    }
                    .shadow(color: .black.opacity(0.15), radius: 22, y: 10)
                    .modifier(QRReveal(shown: qrShown, reduceMotion: reduceMotion))
                    .onAppear { withAnimation(.spring(response: 0.7, dampingFraction: 0.78).delay(0.1)) { qrShown = true } }
                    .accessibilityLabel("QR-код запроса на оплату \(pass.quoteZec ?? "") ZEC")

                if let expires = pass.expiresAt { PriceTimer(expiresAt: expires) }

                VStack(spacing: 10) {
                    Button {
                        if let url = URL(string: uri) {
                            openURL(url) { accepted in
                                if !accepted { model.toast = "Не нашли кошелёк Zcash. Скопируй запрос." }
                            }
                        }
                    } label: {
                        Label("Открыть в кошельке", systemImage: "wallet.bifold.fill")
                    }
                    .buttonStyle(PrimaryButtonStyle())

                    HStack(spacing: 10) {
                        Button { copy(uri, "Запрос скопирован") } label: { Label("Запрос", systemImage: "doc.on.doc") }
                            .buttonStyle(SecondaryButtonStyle())
                        if let address = pass.address {
                            Button { copy(address, "Адрес скопирован") } label: { Label("Адрес", systemImage: "number") }
                                .buttonStyle(SecondaryButtonStyle())
                        }
                    }
                }
                Text("Не меняй memo: по нему платёж находит твой пропуск. Тестнет: TAZ считаются как ZEC.")
                    .font(.system(size: 13))
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
            }
        }
        .padding(20)
        .glassCard(cornerRadius: 32)
    }

    private func copy(_ text: String, _ toast: String) {
        UIPasteboard.general.string = text
        copiedTick += 1
        model.toast = toast
    }

    // MARK: Paid

    private func paid(_ pass: Pass) -> some View {
        VStack(spacing: 20) {
            PassCardView(pass: pass)
                .ripple(at: .center, trigger: celebrate)
                .transition(.asymmetric(insertion: .scale(scale: 0.6).combined(with: .opacity).combined(with: .offset(y: 60)),
                                        removal: .opacity))
            Button {
                var path = model.path
                if path.last == .payment(orderId) { path.removeLast() }
                path.append(.pass(orderId))
                model.path = path
            } label: {
                Label("Открыть пропуск", systemImage: "ticket.fill")
            }
            .buttonStyle(PrimaryButtonStyle())
            Text("Сохрани ссылку-бэкап на экране пропуска: без неё ключ не перенести на другое устройство.")
                .font(.system(size: 13))
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
        }
    }
}

/// QR appears as if developed: blurred and small → crisp, with a scan line passing once.
private struct QRReveal: ViewModifier {
    let shown: Bool
    let reduceMotion: Bool
    func body(content: Content) -> some View {
        content
            .scaleEffect(shown || reduceMotion ? 1 : 0.86)
            .blur(radius: shown || reduceMotion ? 0 : 14)
            .opacity(shown ? 1 : 0)
            .overlay {
                if !reduceMotion {
                    GeometryReader { geo in
                        LinearGradient(colors: [.clear, .zYellow.opacity(0.55), .clear], startPoint: .top, endPoint: .bottom)
                            .frame(height: 60)
                            .offset(y: shown ? geo.size.height : -60)
                            .animation(.easeInOut(duration: 1.1).delay(0.2), value: shown)
                            .blendMode(.multiply)
                    }
                    .clipShape(.rect(cornerRadius: 28))
                    .allowsHitTesting(false)
                }
            }
    }
}

struct QRCodeView: View {
    let text: String
    var body: some View {
        if let image = Self.make(text) {
            Image(uiImage: image).interpolation(.none).resizable().scaledToFit()
        } else {
            Color.clear
        }
    }

    static func make(_ text: String) -> UIImage? {
        let filter = CIFilter.qrCodeGenerator()
        filter.message = Data(text.utf8)
        filter.correctionLevel = "Q"
        guard let out = filter.outputImage else { return nil }
        let scaled = out.transformed(by: CGAffineTransform(scaleX: 10, y: 10))
        guard let cg = CIContext().createCGImage(scaled, from: scaled.extent) else { return nil }
        return UIImage(cgImage: cg)
    }
}

/// "Цена держится ещё 19:43", ticking with a numeric transition; turns into a warning when it runs out.
private struct PriceTimer: View {
    let expiresAt: Date
    var body: some View {
        TimelineView(.periodic(from: .now, by: 1)) { ctx in
            let left = max(0, Int(expiresAt.timeIntervalSince(ctx.date)))
            HStack(spacing: 6) {
                Image(systemName: left > 0 ? "timer" : "exclamationmark.circle.fill")
                if left > 0 {
                    Text("Цена держится ещё")
                    Text(String(format: "%d:%02d", left / 60, left % 60))
                        .font(.mono(15, weight: .bold))
                        .contentTransition(.numericText(countsDown: true))
                        .animation(.snappy, value: left)
                } else {
                    Text("Цена устарела — можно оплатить, но надёжнее купить заново")
                }
            }
            .font(.system(size: 15, weight: .medium))
            .foregroundStyle(left > 0 ? Color.secondary : Color.zDeny)
        }
    }
}

/// Three dots joined by a line that fills as the payment moves on. The current step breathes.
struct PaymentSteps: View {
    let status: OrderStatus
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private var reached: Int {
        switch status {
        case .awaiting, .underpaid: 0
        case .seen: 1
        case .paid: 2
        }
    }

    private let labels = ["Ждём платёж", "Платёж виден", "Оплачено"]
    private let icons = ["hourglass", "eye.fill", "checkmark"]

    var body: some View {
        HStack(alignment: .top, spacing: 0) {
            ForEach(0..<3, id: \.self) { i in
                VStack(spacing: 8) {
                    dot(i)
                    Text(labels[i])
                        .font(.system(size: 12, weight: i == reached ? .bold : .medium))
                        .foregroundStyle(i <= reached ? Color.zText : .secondary)
                        .fixedSize()
                }
                .frame(maxWidth: .infinity)
                .background(alignment: .top) {
                    if i < 2 { connector(i) }
                }
            }
        }
        .padding(.vertical, 14)
        .padding(.horizontal, 8)
        .glassCard(cornerRadius: 22)
        .animation(.spring(response: 0.6, dampingFraction: 0.85), value: reached)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Статус оплаты: \(labels[reached])")
    }

    private func dot(_ i: Int) -> some View {
        ZStack {
            if i == reached && status != .paid && !reduceMotion {
                PhaseAnimator([false, true]) { on in
                    Circle().fill(Color.zYellow.opacity(on ? 0.0 : 0.45))
                        .scaleEffect(on ? 1.9 : 1)
                } animation: { on in on ? .easeOut(duration: 1.3) : .linear(duration: 0.01) }
                .frame(width: 34, height: 34)
            }
            Circle()
                .fill(i <= reached ? Color.zYellow : Color.zText.opacity(0.1))
                .frame(width: 34, height: 34)
            Image(systemName: icons[i])
                .font(.system(size: 14, weight: .bold))
                .foregroundStyle(i <= reached ? Color.zInk : .secondary)
                .symbolEffect(.pulse, options: .repeating, isActive: i == reached && status != .paid)
                .symbolEffect(.bounce, value: reached == i)
        }
        .frame(width: 34, height: 34)
    }

    private func connector(_ i: Int) -> some View {
        GeometryReader { geo in
            let w = geo.size.width
            ZStack(alignment: .leading) {
                Capsule().fill(Color.zText.opacity(0.1))
                Capsule().fill(Color.zYellow).frame(width: i < reached ? w - 44 : 0)
            }
            .frame(width: w - 44, height: 4)
            .offset(x: w / 2 + 22, y: 15)
        }
    }
}
