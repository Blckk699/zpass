// At the door: scan the code on the checker's screen → sign → full green «Проходи» or full red with the reason.
import AVFoundation
import SwiftUI
import VisionKit

struct CheckinFlowView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        ZStack {
            switch model.checkin {
            case .scanning, .none:
                ScannerScreen()
                    .transition(.opacity)
            case .signing(let pass):
                SigningScreen(pass: pass)
                    .transition(.opacity.combined(with: .scale(scale: 1.04)))
            case .admitted(let pass):
                SignalScreen(admit: true, title: "Проходи", body: "Пропуск принят. Контролёр тоже это видит.", fix: nil, pass: pass)
                    .transition(.scale(scale: 1.15).combined(with: .opacity))
            case .denied(let reason, let fix, let pass):
                SignalScreen(admit: false, title: "Не принято", body: reason, fix: fix, pass: pass)
                    .transition(.scale(scale: 1.15).combined(with: .opacity))
            case .problem(let title, let body, let pass):
                ProblemScreen(title: title, message: body, pass: pass)
                    .transition(.move(edge: .bottom).combined(with: .opacity))
            }
        }
        .animation(.spring(response: 0.45, dampingFraction: 0.9), value: model.checkin)
    }
}

// MARK: Scanner

private struct ScannerScreen: View {
    @Environment(AppModel.self) private var model
    @State private var manual = ""
    @State private var showManual = false
    @State private var found = 0

    private var cameraAvailable: Bool {
        DataScannerViewController.isSupported && DataScannerViewController.isAvailable
    }

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            if cameraAvailable {
                QRScanner { text in
                    guard model.checkin == .scanning, let link = PassProtocol.parseLink(text), case .challenge = link else { return }
                    found += 1
                    model.handle(text: text)
                }
                .ignoresSafeArea()
            } else {
                BrandBackground().opacity(0.35)
            }
            Viewfinder()
                .frame(width: 260, height: 260)
            VStack {
                HStack {
                    Button {
                        model.checkin = nil
                    } label: {
                        Image(systemName: "xmark").font(.system(size: 17, weight: .bold)).frame(width: 44, height: 44)
                    }
                    .glassCapsule()
                    .accessibilityLabel("Закрыть")
                    Spacer()
                }
                .padding(.horizontal, 20)
                Spacer()
                VStack(spacing: 14) {
                    Text("Наведи камеру на код у входа")
                        .font(.headline(20))
                    Text(cameraAvailable
                         ? "Пропуск подпишет код прямо на iPhone. Ключ никуда не уходит."
                         : "Камера недоступна. Вставь ссылку кода с экрана контролёра.")
                        .font(.system(size: 15))
                        .foregroundStyle(.white.opacity(0.75))
                        .multilineTextAlignment(.center)
                    if showManual || !cameraAvailable {
                        HStack {
                            TextField("https://zpass.systm.kz/c/…", text: $manual)
                                .textInputAutocapitalization(.never)
                                .autocorrectionDisabled()
                                .font(.mono(14))
                                .submitLabel(.go)
                                .onSubmit { submitManual() }
                            PasteButton(payloadType: String.self) { items in
                                if let s = items.first { manual = s; submitManual() }
                            }
                            .labelStyle(.iconOnly)
                            .buttonBorderShape(.capsule)
                        }
                        .padding(.leading, 16).padding(.trailing, 6).padding(.vertical, 6)
                        .glassCapsule()
                    } else {
                        Button("Ввести ссылку вручную") { withAnimation(.snappy) { showManual = true } }
                            .font(.system(size: 15, weight: .semibold))
                    }
                }
                .foregroundStyle(.white)
                .padding(22)
                .glassCard(cornerRadius: 30)
                .padding(.horizontal, 16)
                .padding(.bottom, 8)
            }
        }
        .environment(\.colorScheme, .dark)
        .sensoryFeedback(.impact(weight: .heavy), trigger: found)
    }

    private func submitManual() {
        if !model.handle(text: manual) { model.toast = "Это не код ZPass" }
    }
}

/// Four corners that breathe, plus a scan line.
private struct Viewfinder: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var on = false

    var body: some View {
        ZStack {
            Corners()
                .stroke(Color.zYellow, style: StrokeStyle(lineWidth: 5, lineCap: .round, lineJoin: .round))
                .scaleEffect(on ? 1.03 : 0.97)
                .shadow(color: .zYellow.opacity(0.6), radius: 10)
            if !reduceMotion {
                GeometryReader { geo in
                    LinearGradient(colors: [.clear, .zYellow.opacity(0.7), .clear], startPoint: .leading, endPoint: .trailing)
                        .frame(height: 2)
                        .shadow(color: .zYellow, radius: 6)
                        .offset(y: on ? geo.size.height - 20 : 20)
                }
                .padding(.horizontal, 18)
            }
        }
        .onAppear {
            guard !reduceMotion else { return }
            withAnimation(.easeInOut(duration: 1.6).repeatForever(autoreverses: true)) { on = true }
        }
        .accessibilityHidden(true)
    }
}

nonisolated private struct Corners: Shape {
    func path(in r: CGRect) -> Path {
        let l: CGFloat = 46, c: CGFloat = 26
        var p = Path()
        // top-left
        p.move(to: CGPoint(x: r.minX, y: r.minY + l)); p.addLine(to: CGPoint(x: r.minX, y: r.minY + c))
        p.addQuadCurve(to: CGPoint(x: r.minX + c, y: r.minY), control: CGPoint(x: r.minX, y: r.minY)); p.addLine(to: CGPoint(x: r.minX + l, y: r.minY))
        // top-right
        p.move(to: CGPoint(x: r.maxX - l, y: r.minY)); p.addLine(to: CGPoint(x: r.maxX - c, y: r.minY))
        p.addQuadCurve(to: CGPoint(x: r.maxX, y: r.minY + c), control: CGPoint(x: r.maxX, y: r.minY)); p.addLine(to: CGPoint(x: r.maxX, y: r.minY + l))
        // bottom-right
        p.move(to: CGPoint(x: r.maxX, y: r.maxY - l)); p.addLine(to: CGPoint(x: r.maxX, y: r.maxY - c))
        p.addQuadCurve(to: CGPoint(x: r.maxX - c, y: r.maxY), control: CGPoint(x: r.maxX, y: r.maxY)); p.addLine(to: CGPoint(x: r.maxX - l, y: r.maxY))
        // bottom-left
        p.move(to: CGPoint(x: r.minX + l, y: r.maxY)); p.addLine(to: CGPoint(x: r.minX + c, y: r.maxY))
        p.addQuadCurve(to: CGPoint(x: r.minX, y: r.maxY - c), control: CGPoint(x: r.minX, y: r.maxY)); p.addLine(to: CGPoint(x: r.minX, y: r.maxY - l))
        return p
    }
}

/// VisionKit live QR scanner.
private struct QRScanner: UIViewControllerRepresentable {
    let onCode: (String) -> Void

    func makeUIViewController(context: Context) -> DataScannerViewController {
        let vc = DataScannerViewController(recognizedDataTypes: [.barcode(symbologies: [.qr])],
                                           qualityLevel: .balanced,
                                           recognizesMultipleItems: false,
                                           isHighFrameRateTrackingEnabled: false,
                                           isPinchToZoomEnabled: true,
                                           isGuidanceEnabled: false,
                                           isHighlightingEnabled: false)
        vc.delegate = context.coordinator
        try? vc.startScanning()
        return vc
    }

    func updateUIViewController(_ vc: DataScannerViewController, context: Context) {
        context.coordinator.onCode = onCode
    }

    static func dismantleUIViewController(_ vc: DataScannerViewController, coordinator: Coordinator) {
        vc.stopScanning()
    }

    func makeCoordinator() -> Coordinator { Coordinator(onCode: onCode) }

    final class Coordinator: NSObject, DataScannerViewControllerDelegate {
        var onCode: (String) -> Void
        init(onCode: @escaping (String) -> Void) { self.onCode = onCode }

        func dataScanner(_ scanner: DataScannerViewController, didAdd items: [RecognizedItem], allItems: [RecognizedItem]) {
            for item in items {
                if case .barcode(let code) = item, let text = code.payloadStringValue { onCode(text) }
            }
        }
    }
}

// MARK: Signing

private struct SigningScreen: View {
    let pass: Pass?
    @State private var spin = false

    var body: some View {
        ZStack {
            BrandBackground(intensity: 1.4)
            VStack(spacing: 22) {
                Image(systemName: "signature")
                    .font(.system(size: 56, weight: .semibold))
                    .foregroundStyle(Color.zYellow)
                    .symbolEffect(.variableColor.iterative, options: .repeating)
                    .padding(28)
                    .background(Circle().fill(Color.zInk))
                    .overlay(
                        Circle().trim(from: 0, to: 0.3)
                            .stroke(Color.zYellow, style: StrokeStyle(lineWidth: 4, lineCap: .round))
                            .rotationEffect(.degrees(spin ? 360 : 0))
                            .padding(-8)
                    )
                Text("Подписываем…").font(.display(34)).kerning(-0.8)
                Text("Ключ не покидает этот iPhone.").foregroundStyle(.secondary)
                if let pass {
                    VStack(spacing: 6) {
                        Text(pass.title).font(.system(size: 16, weight: .semibold))
                        PassNumber(fingerprint: pass.fingerprint, size: 18, loud: .zYellowDeep)
                    }
                    .padding(.top, 8)
                }
            }
            .padding(24)
        }
        .onAppear { withAnimation(.linear(duration: 0.9).repeatForever(autoreverses: false)) { spin = true } }
    }
}

// MARK: Results

private struct SignalScreen: View {
    let admit: Bool
    let title: String
    let body_: String
    let fix: String?
    let pass: Pass?
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var shown = false

    init(admit: Bool, title: String, body: String, fix: String?, pass: Pass?) {
        self.admit = admit
        self.title = title
        self.body_ = body
        self.fix = fix
        self.pass = pass
    }

    var body: some View {
        ZStack {
            ZStack {
                admit ? Color.zAdmit : Color.zDeny
                RadialGradient(colors: [.white.opacity(0.22), .clear], center: .init(x: 0.5, y: 0.3), startRadius: 0, endRadius: 420)
                    .scaleEffect(shown ? 1 : 0.3)
                    .opacity(shown ? 1 : 0)
            }
            .ignoresSafeArea()
            VStack(alignment: .leading, spacing: 0) {
                HStack {
                    Text("ZPass").font(.headline(17))
                    Spacer()
                    Button {
                        model.checkin = nil
                    } label: {
                        Image(systemName: "xmark").font(.system(size: 17, weight: .bold)).frame(width: 44, height: 44)
                    }
                    .glassCapsule(tint: .white.opacity(0.1))
                    .accessibilityLabel("Закрыть")
                }
                Spacer()
                Image(systemName: admit ? "checkmark.circle.fill" : "xmark.octagon.fill")
                    .font(.system(size: 120, weight: .bold))
                    .symbolRenderingMode(.hierarchical)
                    .modifier(SymbolEntrance(shown: shown, reduceMotion: reduceMotion))
                    .padding(.bottom, 24)
                Text(title)
                    .font(.system(size: 76, weight: .heavy))
                    .kerning(-3)
                    .minimumScaleFactor(0.6)
                    .lineLimit(1)
                    .offset(y: shown || reduceMotion ? 0 : 30)
                    .opacity(shown ? 1 : 0)
                Text(body_)
                    .font(.system(size: 22, weight: .semibold))
                    .padding(.top, 6)
                if let fix { Text(fix).font(.system(size: 17)).opacity(0.85).padding(.top, 4) }
                if let pass {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(pass.title).font(.system(size: 16, weight: .semibold)).opacity(0.85)
                        PassNumber(fingerprint: pass.fingerprint, size: 26, quiet: .white.opacity(0.72), loud: .white)
                    }
                    .padding(.top, 28)
                }
                Button(admit ? "Готово" : "Мои пропуска") { model.checkin = nil }
                    .buttonStyle(PrimaryButtonStyle(tint: .white, foreground: admit ? .zAdmit : .zDeny))
                    .padding(.top, 32)
            }
            .foregroundStyle(.white)
            .padding(24)
        }
        .environment(\.colorScheme, .dark)
        .sensoryFeedback(admit ? .success : .error, trigger: shown) { _, new in new }
        .onAppear { withAnimation(.spring(response: 0.55, dampingFraction: 0.7)) { shown = true } }
        .accessibilityElement(children: .contain)
        .accessibilityAddTraits(.isHeader)
    }
}

private struct SymbolEntrance: ViewModifier {
    let shown: Bool
    let reduceMotion: Bool
    func body(content: Content) -> some View {
        if #available(iOS 26.0, *), !reduceMotion {
            content.symbolEffect(.drawOn, isActive: !shown)
        } else {
            content.scaleEffect(shown || reduceMotion ? 1 : 0.4).opacity(shown ? 1 : 0)
        }
    }
}

private struct ProblemScreen: View {
    let title: String
    let message: String
    let pass: Pass?
    @Environment(AppModel.self) private var model

    var body: some View {
        ZStack {
            BrandBackground()
            VStack(alignment: .leading, spacing: 16) {
                Spacer()
                Image(systemName: "exclamationmark.triangle.fill")
                    .font(.system(size: 54))
                    .foregroundStyle(Color.zYellowDeep)
                    .symbolEffect(.bounce, options: .nonRepeating)
                Text(title).font(.display(38)).kerning(-1)
                Text(message).font(.system(size: 17)).foregroundStyle(.secondary)
                if let pass {
                    PassNumber(fingerprint: pass.fingerprint, size: 20, loud: .zYellowDeep).padding(.top, 4)
                }
                VStack(spacing: 10) {
                    Button("Сканировать снова") { model.checkin = .scanning }
                        .buttonStyle(PrimaryButtonStyle())
                    if pass == nil {
                        Button("Импортировать ссылку-бэкап") {
                            model.checkin = nil
                            model.sheet = .importBackup
                        }
                        .buttonStyle(SecondaryButtonStyle())
                    }
                    Button("Закрыть") { model.checkin = nil }
                        .font(.system(size: 16, weight: .semibold))
                        .frame(maxWidth: .infinity)
                        .padding(.top, 4)
                }
                .padding(.top, 16)
            }
            .padding(24)
        }
        .sensoryFeedback(.warning, trigger: title)
    }
}
