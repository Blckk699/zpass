import SwiftUI

@main
struct ZPassApp: App {
    @State private var model = AppModel()
    @State private var motion = TiltMotion()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(model)
                .environment(motion)
                .tint(Color(light: Color(hex: 0x8F6400), dark: .zYellow))
                .onOpenURL { model.handle(url: $0) }
                .task { Self.applyLaunchArguments(model) }
        }
    }

    /// `-zpassOpen <link>` lets screenshots and UI checks start on any screen.
    private static func applyLaunchArguments(_ model: AppModel) {
        let args = ProcessInfo.processInfo.arguments
        if let i = args.firstIndex(of: "-zpassOpen"), i + 1 < args.count { model.handle(text: args[i + 1]) }
        if let i = args.firstIndex(of: "-zpassRoute"), i + 1 < args.count {
            let value = args[i + 1]
            if value == "scan" { model.startScanning() }
            else if value == "import" { model.sheet = .importBackup }
            else if value == "open" { model.sheet = .openLink }
            else if value.hasPrefix("pass:") { model.path = [.pass(String(value.dropFirst(5)))] }
            else if value.hasPrefix("pay:") { model.path = [.payment(String(value.dropFirst(4)))] }
            else if value == "first" { if let p = model.store.sorted.first { model.path = [.pass(p.orderId)] } }
            #if DEBUG
            // Signal screens for screenshots (a real door code needs the organizer's checker page).
            else if value == "admit", let p = model.store.sorted.first { model.checkin = .admitted(p) }
            else if value == "deny", let p = model.store.sorted.first { model.checkin = AppModel.state(for: "already_used", pass: p) }
            #endif
            else if value == "firstpay" { if let p = model.store.sorted.last(where: { !$0.isPaid }) { model.path = [.payment(p.orderId)] } }
        }
    }
}

struct RootView: View {
    @Environment(AppModel.self) private var model
    @Namespace private var zoom

    var body: some View {
        @Bindable var model = model
        NavigationStack(path: $model.path) {
            HomeView()
                .navigationDestination(for: Route.self) { route in
                    switch route {
                    case .pass(let id): PassDetailView(orderId: id).zoomDestination(id: id, in: zoom)
                    case .offer(let slug): OfferView(slug: slug)
                    case .payment(let id): PaymentView(orderId: id).zoomDestination(id: id, in: zoom)
                    }
                }
        }
        .environment(\.zoomNamespace, zoom)
        .sheet(item: $model.sheet) { sheet in
            switch sheet {
            case .openLink: OpenLinkSheet().presentationDetents([.medium])
            case .importBackup: ImportSheet().presentationDetents([.medium, .large])
            }
        }
        .fullScreenCover(isPresented: Binding(get: { model.checkin != nil }, set: { if !$0 { model.checkin = nil } })) {
            CheckinFlowView()
        }
        .overlay(alignment: .top) { ToastView() }
    }
}

struct ToastView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        Group {
            if let text = model.toast {
                Text(text)
                    .font(.system(size: 15, weight: .semibold))
                    .padding(.horizontal, 18).padding(.vertical, 12)
                    .glassCapsule()
                    .transition(.move(edge: .top).combined(with: .opacity).combined(with: .scale(scale: 0.9)))
                    .task(id: text) {
                        try? await Task.sleep(for: .seconds(2.4))
                        withAnimation(.spring(response: 0.35, dampingFraction: 1)) { model.toast = nil }
                    }
            }
        }
        .animation(.spring(response: 0.4, dampingFraction: 0.85), value: model.toast)
        .padding(.top, 8)
    }
}
