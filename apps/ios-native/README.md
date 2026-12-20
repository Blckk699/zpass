# ZPass for iOS (native)

SwiftUI app for buyers: buy a ticket in shielded ZEC, keep the pass on the iPhone, and check in at the door.
It talks straight to `https://zpass.systm.kz`; no server changes were needed.

| Screen | What it does |
| --- | --- |
| Мои пропуска | Wallet of pass cards (ink ticket, holographic foil that follows the tilt, 4×4 pass number with the last group in yellow). Tap → zoom into the pass. |
| Событие | `/o/<slug>` read from the public page: title, when, where, ₸ and ≈ZEC, seats left, «Купить билет». |
| Оплата | Ed25519 key made on the device (Keychain), order created, ZIP-321 QR, «Открыть в кошельке», 20-minute price timer, live steps Ждём платёж → Платёж виден → Оплачено, then ripple + confetti + haptics. |
| Пропуск | Large card you can turn with a finger, «Пройти на вход», backup link (share/copy, hidden by default). |
| Вход | VisionKit QR scanner for the door code `/c/<challengeId>` → signs `ZPASS1|purpose|challengeId|offerId` → full green «Проходи» or red with the reason. Without a camera (Simulator) the code link can be pasted. |
| Восстановить | Import a backup link `/p/<orderId>#k=<base64url seed>&o=<offerId>`. |

Links: `zpass://o/<slug>`, `zpass://c/<id>`, `zpass://p/<orderId>#k=…&o=…`, and the same `https://zpass.systm.kz/…` links pasted in the app.

## Build

```sh
brew install xcodegen          # once
cd apps/ios-native
xcodegen generate              # project.yml → ZPass.xcodeproj (the generated project is committed too)
xcodebuild -downloadComponent MetalToolchain   # once, Xcode 26+ ships the Metal compiler separately (~840 MB)
xcodebuild -project ZPass.xcodeproj -scheme ZPass -destination 'platform=iOS Simulator,name=iPhone 18 Pro' test
```

Without the Metal Toolchain, add `ZPASS_METAL_EXCLUDE='*.metal' ZPASS_METAL_FLAG=` to the `xcodebuild` line: the foil,
ripple and shimmer then use SwiftUI-only versions (gradients and keyframes) instead of `Effects/Shaders.metal`.

Bundle id `kz.systm.zpass.native`, iOS 18+, Liquid Glass on iOS 26+ (material fallback below).
Debug launch arguments for screenshots: `-zpassOpen <link>` and `-zpassRoute scan|import|open|first|firstpay`.

## Protocol

`ZPass/Model/PassProtocol.swift` mirrors `src/lib/crypto.ts`, `protocol.ts` and `pass-backup.ts`. The pass secret is
the 32-byte Ed25519 seed (noble's secret key), which is exactly `Curve25519.Signing.PrivateKey(rawRepresentation:)`.
`ZPassTests` checks the public key, fingerprint, backup link and signature verification against values produced by
the web code.
