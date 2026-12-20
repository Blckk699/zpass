// An event: what, when, where, the price in ₸ and ≈ZEC, seats left, and one action.
import SwiftUI

struct OfferView: View {
    let slug: String
    @Environment(AppModel.self) private var model
    @State private var offer: Offer?
    @State private var error: String?
    @State private var buying = false
    @State private var buyError: String?

    var body: some View {
        ZStack(alignment: .bottom) {
            BrandBackground()
            if let offer {
                ScrollView {
                    content(offer)
                        .padding(.horizontal, 22)
                        .padding(.bottom, 150)
                }
                .scrollIndicators(.hidden)
                buyBar(offer)
                    .transition(.move(edge: .bottom).combined(with: .opacity))
            } else if let error {
                ContentUnavailableView {
                    Label("Не открылось", systemImage: "wifi.exclamationmark")
                } description: {
                    Text(error)
                } actions: {
                    Button("Попробовать снова") { Task { await load() } }
                        .buttonStyle(.borderedProminent)
                }
            } else {
                OfferSkeleton()
            }
        }
        .navigationBarTitleDisplayMode(.inline)
        .task { await load() }
        .animation(.spring(response: 0.5, dampingFraction: 0.9), value: offer)
    }

    private func load() async {
        error = nil
        do {
            offer = try await model.api.offer(slug: slug)
        } catch {
            self.error = (error as? LocalizedError)?.errorDescription ?? "Попробуй ещё раз."
        }
    }

    private func content(_ offer: Offer) -> some View {
        VStack(alignment: .leading, spacing: 22) {
            VStack(alignment: .leading, spacing: 12) {
                Tag(text: offer.kind)
                Text(offer.title)
                    .font(.display(42)).kerning(-1.4)
                    .foregroundStyle(Color.zText)
                    .fixedSize(horizontal: false, vertical: true)
                if let org = offer.organizer {
                    Label(org, systemImage: "checkmark.seal.fill")
                        .font(.system(size: 15, weight: .semibold))
                        .foregroundStyle(.secondary)
                }
            }
            .padding(.top, 8)

            VStack(alignment: .leading, spacing: 0) {
                if let when = offer.when { fact("calendar", "Когда", when) }
                if offer.when != nil && offer.venue != nil { Divider().padding(.leading, 52) }
                if let venue = offer.venue { fact("mappin.and.ellipse", "Где", venue) }
            }
            .glassCard()

            if let about = offer.about {
                Text(about)
                    .font(.system(size: 17))
                    .foregroundStyle(Color.zText.opacity(0.85))
                    .fixedSize(horizontal: false, vertical: true)
            }

            HowItWorks()
        }
    }

    private func fact(_ icon: String, _ label: String, _ value: String) -> some View {
        HStack(spacing: 14) {
            Image(systemName: icon)
                .font(.system(size: 17, weight: .semibold))
                .foregroundStyle(Color.zInk)
                .frame(width: 36, height: 36)
                .background(Color.zYellow, in: .rect(cornerRadius: 10))
            VStack(alignment: .leading, spacing: 2) {
                Text(label).font(.system(size: 13)).foregroundStyle(.secondary)
                Text(value).font(.system(size: 16, weight: .semibold))
            }
            Spacer()
        }
        .padding(14)
    }

    private func buyBar(_ offer: Offer) -> some View {
        VStack(spacing: 12) {
            HStack(alignment: .firstTextBaseline) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(offer.priceKzt ?? "")
                        .font(.display(30)).kerning(-0.8)
                    if let zec = offer.priceZec {
                        Text("≈ \(zec) ZEC").font(.mono(14)).foregroundStyle(.secondary)
                    }
                }
                Spacer()
                if let seats = offer.seats {
                    Text(seats)
                        .font(.system(size: 13, weight: .semibold))
                        .padding(.horizontal, 10).padding(.vertical, 6)
                        .background(Color.zText.opacity(0.07), in: .capsule)
                }
            }
            if let buyError {
                Text(buyError).font(.system(size: 14)).foregroundStyle(Color.zDeny)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            Button {
                Task { await buy(offer) }
            } label: {
                HStack(spacing: 10) {
                    if buying { ProgressView().tint(.zInk) }
                    Text(offer.soldOut ? "Мест нет" : buying ? "Создаём пропуск…" : "Купить билет")
                }
            }
            .buttonStyle(PrimaryButtonStyle())
            .disabled(buying || offer.soldOut)
            .sensoryFeedback(.impact(weight: .medium), trigger: buying) { _, new in new }
            Text("Ключ пропуска создаётся на этом iPhone. Ни почты, ни аккаунта.")
                .font(.system(size: 12))
                .foregroundStyle(.secondary)
        }
        .padding(18)
        .glassCard(cornerRadius: 30)
        .padding(.horizontal, 12)
        .padding(.bottom, 4)
    }

    private func buy(_ offer: Offer) async {
        buying = true
        buyError = nil
        defer { buying = false }
        do {
            let pass = try await model.buy(offer)
            var path = model.path
            if path.last == .offer(slug) { path.removeLast() }
            path.append(.payment(pass.orderId))
            model.path = path
        } catch {
            buyError = (error as? LocalizedError)?.errorDescription ?? "Не удалось создать заказ. Попробуй ещё раз."
        }
    }
}

private struct HowItWorks: View {
    private let steps: [(String, String, String)] = [
        ("qrcode", "Оплати в ZEC", "Отсканируй QR кошельком Zcash. Деньги идут продавцу напрямую."),
        ("key.fill", "Получи пропуск", "Ключ создаётся на iPhone и хранится в Связке ключей."),
        ("door.left.hand.open", "Отсканируй код на входе", "Отсканируй код у входа — экран контролёра станет зелёным."),
    ]

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("Как это работает").font(.headline(20))
            ForEach(Array(steps.enumerated()), id: \.offset) { i, s in
                HStack(alignment: .top, spacing: 14) {
                    Text("\(i + 1)")
                        .font(.mono(15, weight: .bold))
                        .frame(width: 30, height: 30)
                        .background(Color.zYellow.opacity(0.25), in: .circle)
                    VStack(alignment: .leading, spacing: 3) {
                        Label(s.1, systemImage: s.0).font(.system(size: 16, weight: .semibold))
                        Text(s.2).font(.system(size: 15)).foregroundStyle(.secondary)
                    }
                }
            }
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .glassCard()
    }
}

private struct OfferSkeleton: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            RoundedRectangle(cornerRadius: 8).frame(width: 90, height: 24)
            RoundedRectangle(cornerRadius: 10).frame(height: 44)
            RoundedRectangle(cornerRadius: 10).frame(width: 220, height: 44)
            RoundedRectangle(cornerRadius: 24).frame(height: 130).padding(.top, 10)
            Spacer()
        }
        .foregroundStyle(Color.zText.opacity(0.08))
        .shimmer(period: 1.6)
        .padding(22)
        .accessibilityLabel("Загружаем событие")
    }
}
