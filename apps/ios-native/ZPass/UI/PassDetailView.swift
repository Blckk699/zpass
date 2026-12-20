// The full pass: a large card you can turn with a finger (and with the phone), the door action, the backup link.
import SwiftUI

struct PassDetailView: View {
    let orderId: String
    @Environment(AppModel.self) private var model
    @Environment(TiltMotion.self) private var motion
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.dismiss) private var dismiss
    @State private var drag: CGSize = .zero
    @State private var showBackup = false
    @State private var confirmDelete = false
    @State private var copied = 0

    var body: some View {
        ZStack {
            BrandBackground(intensity: 1.2)
            if let pass = model.store.pass(orderId) {
                ScrollView {
                    VStack(spacing: 24) {
                        card(pass)
                        actions(pass)
                        details(pass)
                    }
                    .padding(.horizontal, 22)
                    .padding(.bottom, 40)
                }
                .scrollIndicators(.hidden)
            } else {
                ContentUnavailableView("Пропуск удалён", systemImage: "ticket")
            }
        }
        .navigationTitle("")
        .navigationBarTitleDisplayMode(.inline)
        .onAppear { motion.recenter(); motion.start() }
        .onDisappear { motion.stop() }
        .task { await model.refresh(orderId) }
        .confirmationDialog("Удалить пропуск с этого iPhone?", isPresented: $confirmDelete, titleVisibility: .visible) {
            Button("Удалить", role: .destructive) {
                model.store.remove(orderId)
                dismiss()
            }
        } message: {
            Text("Без ссылки-бэкапа восстановить его будет нельзя.")
        }
    }

    private func card(_ pass: Pass) -> some View {
        let rx = Double(-drag.height / 14)
        let ry = Double(drag.width / 14)
        return PassCardView(pass: pass, large: true, foilExtra: CGPoint(x: drag.width / 160, y: drag.height / 220))
            .frame(maxWidth: 360)
            .rotation3DEffect(.degrees(reduceMotion ? 0 : rx), axis: (x: 1, y: 0, z: 0), perspective: 0.5)
            .rotation3DEffect(.degrees(reduceMotion ? 0 : ry), axis: (x: 0, y: 1, z: 0), perspective: 0.5)
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { v in
                        // Rubber band: follows 1:1 at first, resists further out.
                        func rb(_ x: CGFloat) -> CGFloat { (x * 220 * 0.55) / (220 + 0.55 * abs(x)) }
                        drag = CGSize(width: rb(v.translation.width), height: rb(v.translation.height))
                    }
                    .onEnded { v in
                        withAnimation(.interpolatingSpring(mass: 1, stiffness: 170, damping: 14, initialVelocity: 0)) { drag = .zero }
                    }
            )
            .padding(.top, 8)
            .accessibilityAddTraits(.isImage)
    }

    private func actions(_ pass: Pass) -> some View {
        VStack(spacing: 12) {
            if pass.isPaid {
                Button {
                    model.startScanning()
                } label: {
                    Label("Пройти на вход", systemImage: "qrcode.viewfinder")
                }
                .buttonStyle(PrimaryButtonStyle())
            } else {
                Button {
                    model.path.append(.payment(pass.orderId))
                } label: {
                    Label("К оплате", systemImage: "creditcard")
                }
                .buttonStyle(PrimaryButtonStyle())
            }
            HStack(spacing: 12) {
                if let link = backupLink(pass) {
                    ShareLink(item: link, subject: Text("Ссылка-бэкап ZPass")) {
                        Label("Бэкап", systemImage: "square.and.arrow.up")
                    }
                    .buttonStyle(SecondaryButtonStyle())
                }
                Button {
                    confirmDelete = true
                } label: {
                    Label("Удалить", systemImage: "trash")
                }
                .buttonStyle(SecondaryButtonStyle())
            }
        }
        .frame(maxWidth: 360)
    }

    private func details(_ pass: Pass) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            Label("Ссылка-бэкап", systemImage: "key.horizontal.fill")
                .font(.headline(17))
                .symbolEffect(.wiggle, value: copied)
            Text("Это единственный способ вернуть пропуск на другом устройстве. В ней ключ: не публикуй её, сохрани в заметки или менеджер паролей.")
                .font(.system(size: 15))
                .foregroundStyle(.secondary)
            if let link = backupLink(pass) {
                Text(showBackup ? link : String(repeating: "•", count: 42))
                    .font(.mono(13))
                    .lineLimit(showBackup ? nil : 1)
                    .contentTransition(.opacity)
                    .padding(12)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.zText.opacity(0.06), in: .rect(cornerRadius: 12))
                    .textSelection(.enabled)
                HStack {
                    Button(showBackup ? "Скрыть" : "Показать") { withAnimation(.snappy) { showBackup.toggle() } }
                    Spacer()
                    Button {
                        UIPasteboard.general.setItems([[UIPasteboard.typeAutomatic: link]],
                                                      options: [.expirationDate: Date.now.addingTimeInterval(120)])
                        copied += 1
                        model.toast = "Скопировано на 2 минуты"
                    } label: {
                        Label("Копировать", systemImage: "doc.on.doc")
                    }
                }
                .font(.system(size: 15, weight: .semibold))
                .sensoryFeedback(.success, trigger: copied)
            }
            Divider().padding(.vertical, 4)
            row("Номер пропуска", PassProtocol.groups(pass.fingerprint).joined(separator: " "), mono: true)
            if let block = pass.blockHeight { row("Блок", "\(block)", mono: true) }
            if let kzt = pass.amountKzt { row("Цена", "\(Int(kzt).formatted()) ₸") }
            row("Заказ", pass.orderId, mono: true)
        }
        .padding(20)
        .frame(maxWidth: 360)
        .glassCard()
    }

    private func row(_ label: String, _ value: String, mono: Bool = false) -> some View {
        HStack(alignment: .firstTextBaseline) {
            Text(label).foregroundStyle(.secondary)
            Spacer()
            Text(value).font(mono ? .mono(14) : .system(size: 15, weight: .semibold)).multilineTextAlignment(.trailing)
        }
        .font(.system(size: 15))
    }

    private func backupLink(_ pass: Pass) -> String? {
        guard let secret = model.store.secret(for: pass.orderId) else { return nil }
        return PassProtocol.backupLink(.init(orderId: pass.orderId, offerId: pass.offerId, secretHex: secret))
    }
}
