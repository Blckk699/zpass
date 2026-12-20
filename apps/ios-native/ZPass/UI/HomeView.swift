// "Мои пропуска": the wallet. Cards scroll as a stack that tilts away at the edges; tapping one zooms into it.
import SwiftUI

extension EnvironmentValues {
    @Entry var zoomNamespace: Namespace.ID?
}

struct HomeView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.zoomNamespace) private var zoom
    @Environment(TiltMotion.self) private var motion
    @State private var appeared = false

    var body: some View {
        ZStack(alignment: .bottom) {
            BrandBackground()
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    header
                    if model.store.passes.isEmpty {
                        EmptyWallet()
                    } else {
                        ForEach(Array(model.store.sorted.enumerated()), id: \.element.id) { index, pass in
                            card(pass, index: index)
                        }
                    }
                }
                .padding(.horizontal, 20)
                .padding(.bottom, 140)
            }
            .scrollIndicators(.hidden)
            .refreshable { await model.refreshPending() }

            if model.store.passes.contains(where: \.isPaid) { checkinBar }
        }
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Menu {
                    Button("Открыть событие по ссылке", systemImage: "link") { model.sheet = .openLink }
                    Button("Купить на демо-митап", systemImage: "ticket") { model.path.append(.offer("demo-meetup")) }
                    Button("Восстановить из ссылки-бэкапа", systemImage: "arrow.down.doc") { model.sheet = .importBackup }
                } label: {
                    Image(systemName: "plus").font(.system(size: 17, weight: .bold))
                }
                .accessibilityLabel("Добавить пропуск")
            }
        }
        .task { await model.refreshPending() }
        .onAppear { motion.start() }
        .onDisappear { motion.stop() }
        .onAppear { withAnimation(.spring(response: 0.6, dampingFraction: 0.85).delay(0.05)) { appeared = true } }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Мои пропуска")
                .font(.display(40)).kerning(-1.2)
                .foregroundStyle(Color.zText)
            Text("Ключи живут только на этом iPhone. Без имени и аккаунта.")
                .font(.system(size: 15))
                .foregroundStyle(.secondary)
        }
        .padding(.top, 4)
    }

    private func card(_ pass: Pass, index: Int) -> some View {
        Button {
            model.path.append(pass.isPaid ? .pass(pass.orderId) : .payment(pass.orderId))
        } label: {
            PassCardView(pass: pass)
                .zoomSource(id: pass.orderId, in: zoom)
        }
        .buttonStyle(CardPressStyle())
        .scrollTransition(.interactive, axis: .vertical) { content, phase in
            content
                .scaleEffect(phase.isIdentity ? 1 : 0.92)
                .rotation3DEffect(.degrees(phase.value * -14), axis: (x: 1, y: 0, z: 0), perspective: 0.6)
                .opacity(phase.isIdentity ? 1 : 0.75)
                .blur(radius: phase.isIdentity ? 0 : 1.5)
        }
        .offset(y: appeared ? 0 : 80 + CGFloat(index) * 40)
        .opacity(appeared ? 1 : 0)
        .animation(.spring(response: 0.55, dampingFraction: 0.82).delay(Double(index) * 0.06), value: appeared)
        .contextMenu {
            if let link = backupLink(pass) {
                ShareLink(item: link) { Label("Поделиться ссылкой-бэкапом", systemImage: "square.and.arrow.up") }
            }
            Button("Удалить с этого iPhone", systemImage: "trash", role: .destructive) {
                withAnimation(.spring(response: 0.4, dampingFraction: 1)) { model.store.remove(pass.orderId) }
            }
        }
    }

    private func backupLink(_ pass: Pass) -> String? {
        guard let secret = model.store.secret(for: pass.orderId) else { return nil }
        return PassProtocol.backupLink(.init(orderId: pass.orderId, offerId: pass.offerId, secretHex: secret))
    }

    private var checkinBar: some View {
        Button {
            model.startScanning()
        } label: {
            Label("Пройти на вход", systemImage: "qrcode.viewfinder")
                .symbolEffect(.bounce, options: .nonRepeating, value: appeared)
        }
        .buttonStyle(PrimaryButtonStyle())
        .padding(.horizontal, 20)
        .padding(.bottom, 12)
        .sensoryFeedback(.impact(weight: .light), trigger: model.checkin == .scanning)
    }
}

/// Press feedback on touch-down: the card sinks a little, springs back on release.
struct CardPressStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .brightness(configuration.isPressed ? -0.03 : 0)
            .animation(.spring(response: 0.25, dampingFraction: 1), value: configuration.isPressed)
    }
}

private struct EmptyWallet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var float = false

    var body: some View {
        VStack(spacing: 22) {
            Image("Logo")
                .resizable()
                .frame(width: 120, height: 120)
                .holoFoil(strength: 0.8)
                .clipShape(.rect(cornerRadius: 30, style: .continuous))
                .shadow(color: .zYellow.opacity(0.5), radius: 30, y: 12)
                .offset(y: float ? -6 : 6)
                .rotation3DEffect(.degrees(float ? 6 : -6), axis: (x: 0.3, y: 1, z: 0))
                .onAppear {
                    guard !reduceMotion else { return }
                    withAnimation(.easeInOut(duration: 2.6).repeatForever(autoreverses: true)) { float = true }
                }
            VStack(spacing: 8) {
                Text("Пока пусто").font(.display(28)).kerning(-0.6)
                Text("Купи билет за shielded ZEC — пропуск появится здесь. Никто не узнает, кто ты.")
                    .font(.system(size: 16))
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
            }
            VStack(spacing: 10) {
                Button("Купить билет на демо-митап") { model.path.append(.offer("demo-meetup")) }
                    .buttonStyle(PrimaryButtonStyle())
                Button("Открыть событие по ссылке") { model.sheet = .openLink }
                    .buttonStyle(SecondaryButtonStyle())
                Button("Восстановить из ссылки-бэкапа") { model.sheet = .importBackup }
                    .font(.system(size: 15, weight: .semibold))
                    .padding(.top, 4)
            }
        }
        .frame(maxWidth: .infinity)
        .padding(.top, 48)
    }
}

extension View {
    @ViewBuilder
    func zoomSource(id: String, in ns: Namespace.ID?) -> some View {
        if let ns { matchedTransitionSource(id: id, in: ns) } else { self }
    }

    @ViewBuilder
    func zoomDestination(id: String, in ns: Namespace.ID?) -> some View {
        if let ns { navigationTransition(.zoom(sourceID: id, in: ns)) } else { self }
    }
}
