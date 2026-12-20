// Small sheets: open an event by link, restore a pass from its backup link.
import SwiftUI

struct OpenLinkSheet: View {
    @Environment(AppModel.self) private var model
    @State private var text = "https://zpass.systm.kz/o/demo-meetup"
    @State private var invalid = 0
    @FocusState private var focused: Bool

    var body: some View {
        SheetScaffold(icon: "link", title: "Открыть событие", subtitle: "Вставь ссылку вида zpass.systm.kz/o/… или просто её конец.") {
            LinkField(text: $text, placeholder: "https://zpass.systm.kz/o/…", invalid: invalid, onSubmit: submit)
                .focused($focused)
            Button("Открыть", action: submit).buttonStyle(PrimaryButtonStyle())
        }
    }

    private func submit() {
        guard let link = PassProtocol.parseLink(text), case .offer = link else {
            invalid += 1
            return
        }
        model.handle(text: text)
    }
}

struct ImportSheet: View {
    @Environment(AppModel.self) private var model
    @State private var text = ""
    @State private var invalid = 0
    @State private var working = false

    var body: some View {
        SheetScaffold(icon: "arrow.down.doc.fill", title: "Восстановить пропуск",
                      subtitle: "Вставь ссылку-бэкап: …/p/<заказ>#k=…. Ключ из ссылки сохранится в Связке ключей этого iPhone.") {
            LinkField(text: $text, placeholder: "https://zpass.systm.kz/p/…#k=…", invalid: invalid, onSubmit: submit)
            Button {
                submit()
            } label: {
                HStack { if working { ProgressView().tint(.zInk) }; Text("Восстановить") }
            }
            .buttonStyle(PrimaryButtonStyle())
            .disabled(working || text.isEmpty)
        }
    }

    private func submit() {
        guard let b = PassProtocol.parseBackup(text) else {
            invalid += 1
            model.toast = "Это не ссылка-бэкап ZPass"
            return
        }
        working = true
        Task {
            await model.importBackup(b)
            working = false
        }
    }
}

private struct SheetScaffold<Content: View>: View {
    let icon: String
    let title: String
    let subtitle: String
    @ViewBuilder var content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            Image(systemName: icon)
                .font(.system(size: 22, weight: .bold))
                .foregroundStyle(Color.zInk)
                .frame(width: 48, height: 48)
                .background(Color.zYellow, in: .rect(cornerRadius: 14, style: .continuous))
                .symbolEffect(.bounce, options: .nonRepeating)
            VStack(alignment: .leading, spacing: 6) {
                Text(title).font(.display(28)).kerning(-0.6)
                Text(subtitle).font(.system(size: 15)).foregroundStyle(.secondary)
            }
            content
            Spacer(minLength: 0)
        }
        .padding(24)
        .padding(.top, 8)
        .presentationBackground(.regularMaterial)
        .presentationCornerRadius(34)
    }
}

private struct LinkField: View {
    @Binding var text: String
    let placeholder: String
    let invalid: Int
    let onSubmit: () -> Void

    var body: some View {
        HStack(spacing: 8) {
            TextField(placeholder, text: $text, axis: .vertical)
                .lineLimit(1...3)
                .font(.mono(14))
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .keyboardType(.URL)
                .submitLabel(.go)
                .onSubmit(onSubmit)
            PasteButton(payloadType: String.self) { items in
                if let s = items.first { text = s.trimmingCharacters(in: .whitespacesAndNewlines) }
            }
            .labelStyle(.iconOnly)
            .buttonBorderShape(.capsule)
            .tint(.zYellow)
        }
        .padding(.leading, 16).padding(.trailing, 6).padding(.vertical, 8)
        .background(Color.zText.opacity(0.06), in: .rect(cornerRadius: 18, style: .continuous))
        .keyframeAnimator(initialValue: 0.0, trigger: invalid) { view, x in
            view.offset(x: x)
        } keyframes: { _ in
            KeyframeTrack {
                SpringKeyframe(-10, duration: 0.07)
                SpringKeyframe(9, duration: 0.07)
                SpringKeyframe(-6, duration: 0.07)
                SpringKeyframe(0, duration: 0.15)
            }
        }
        .sensoryFeedback(.error, trigger: invalid)
    }
}
