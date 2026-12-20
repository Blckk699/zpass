# ZPass — native Android (Kotlin + Jetpack Compose)

Native client for https://zpass.systm.kz: buy an anonymous pass with shielded ZEC (testnet), keep it on the phone, pass the door by signing the checker's one-time challenge.

## Build

```sh
cd apps/android-native
echo "sdk.dir=$HOME/Library/Android/sdk" > local.properties   # untracked
JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home ./gradlew assembleDebug testDebugUnitTest lintDebug
# → app/build/outputs/apk/debug/app-debug.apk
```

applicationId `kz.systm.zpass.nativeapp`, minSdk 28, target/compile 37.

## What it does

- **Мои пропуска** — stacked ticket cards (event, date, 4×4 pass number with the last group in yellow, status).
- **Покупка** — event by link (`https://zpass.systm.kz/o/<slug>`, `zpass://o/<slug>`, or pasted), price in ₸ and ≈ZEC, seats left → «Купить билет» creates an Ed25519 key on the device, `POST /api/orders` with the pubkey (memo `ZPASS1:<pubkey>` is in the ZIP-321 URI) → QR of the payment request, «Открыть в кошельке», copy buttons, 20-min price timer, polling progress Ждём платёж → Платёж виден → Оплачено, confetti + haptics.
- **Вход** — CameraX + ML Kit reads the door QR (`/c/<challengeId>`), signs `ZPASS1|checkin|<challengeId>|<offerId>`, `POST /api/challenges/:id/respond` → full-screen green «Проходи» or red with the reason.
- **Импорт** — backup link `…/p/<orderId>#k=<base64url seed>&o=<offerId>` (same format as the web).

## Protocol parity

`crypto/PassCrypto.kt` mirrors `src/lib/crypto.ts` + `src/lib/protocol.ts` with BouncyCastle Ed25519 (32-byte seed = secret).
`PassCryptoTest` checks pubkey, signature and fingerprint against values produced by the web code.

The server has no JSON endpoint for an offer, so the event screen reads the server-rendered `/o/<slug>` page (Russian locale cookie) — see `OfferParser`.

## Storage

Passes (including the secret seed) are stored in `EncryptedSharedPreferences` (AES-256-GCM, key in Android Keystore). Excluded from cloud backup and device transfer.

## Effects

AGSL animated mesh background (Canvas fallback < API 33), AGSL holographic foil on the pass that follows device tilt (game rotation vector) and finger drag, shared-element card → pass morph, spring nav transitions with predictive back, `AnimatedContent` payment steps with pulsing active step, QR modules rippling in from the centre, confetti particles + haptic composition on paid, circular colour-flood + self-drawing check on check-in, frosted glass panels and background blur behind sheets, edge-to-edge, light/dark. With animations removed in system settings (animator scale 0) the shaders stop, confetti and reveals are skipped.

## Debug-only previews

Debug builds accept two extra deep links so the result screens can be shown without a paid pass or a live checker (nothing is stored or sent):

- `adb shell am start -d "zpass://preview-pay" kz.systm.zpass.nativeapp` — plays Ждём платёж → Платёж виден → Оплачено with confetti on the newest pass.
- `zpass://c/preview-ok`, `zpass://c/preview-deny` — green «Проходи» / red «Не принято».

Release builds ignore them (`BuildConfig.DEBUG`).

## Screenshots

`screenshots/` — every screen on a Pixel 8 emulator (API 36), light and dark for home, event, payment and pass. `capacitor-apk.png` is the existing Capacitor shell (`~/Documents/zpass-apk/ZPass-debug.apk`) loading `/my`.
