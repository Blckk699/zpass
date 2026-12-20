# ZPass for iOS and Android

Thin native shells made with [Capacitor](https://capacitorjs.com) 9. Each app is a full-screen WebView that loads the live site, `https://zpass.systm.kz/my`. A deploy of the web app reaches both apps at once, with no store release.

| | |
|---|---|
| App id | `kz.systm.zpass` |
| Start page | `/my` (My passes) |
| iOS | 16.0+, Swift Package Manager (no CocoaPods) |
| Android | API 26+ (Android 8), target/compile SDK 37 |

The same site also installs as a PWA ("Add to Home Screen" on iOS, "Install app" in Chrome on Android). The shells are for people who want an app icon from a file or a store.

## How it behaves

- **Navigation.** Pages on `zpass.systm.kz` stay inside the app (`server.allowNavigation`). Every other link goes to the system. `zcash:` payment links ("Open in wallet") open the installed Zcash wallet (Zashi, YWallet). Explorer, GitHub and Telegram links open in the browser or their own app. If no wallet is installed, iOS does nothing and the payment page stays open, so the buyer can still copy the amount, address and memo or scan the QR code. No plugin is needed: Capacitor hands non-app URLs to `UIApplication.open` on iOS and to an `ACTION_VIEW` intent on Android.
- **Where the pass lives.** The pass key is kept in the WebView's IndexedDB, under the app's own data. It is **not shared** with Safari, Chrome or the PWA: a pass bought in the browser does not appear in the app, and the other way round. Move a pass with its backup link (`/p/<id>#k=…`). Deleting the app, or clearing its data on Android, deletes the passes, just like clearing site data in a browser. Tell buyers to keep the backup link.
- **Offline.** No offline cache. Without a connection the app shows `www/index.html`, a one-line "needs a connection" page.
- **Safe areas.** The site uses `viewport-fit=cover` and `env(safe-area-inset-*)`: the header clears the notch and the buy bar clears the home indicator. This needs the web change from PR #91 to be deployed. Until then the prod header sits under the status bar in the iOS shell (`screenshots/ios-shell-prod-before-fix.png`).

## Build

```bash
cd apps/mobile
npm ci
npx cap sync          # copies capacitor.config.ts into ios/ and android/
```

`ZPASS_URL` points a debug build at another server, for example a dev machine on the LAN:

```bash
ZPASS_URL=http://192.168.1.20:3000/my npx cap sync
```

Run `npx cap sync` again without it before a release build.

### iOS

Needs Xcode (built with Xcode 27.3).

```bash
npx cap open ios      # opens ios/App/App.xcodeproj; pick a simulator and press Run
```

Or from the command line, for a simulator:

```bash
cd ios/App
xcodebuild -project App.xcodeproj -scheme App -configuration Debug -sdk iphonesimulator \
  -destination 'platform=iOS Simulator,name=iPhone 17' -derivedDataPath build CODE_SIGNING_ALLOWED=NO build
xcrun simctl install booted build/Build/Products/Debug-iphonesimulator/App.app
xcrun simctl launch booted kz.systm.zpass
```

For a real iPhone, set a Team under Signing & Capabilities in Xcode. A free Apple ID works for your own device.

### Android

Needs JDK 21 and the Android SDK (platform 37, build-tools). The simplest way is to install Android Studio and open the project in it. From the command line:

```bash
brew install --cask temurin@21 android-commandlinetools
export ANDROID_HOME="$(brew --prefix)/share/android-commandlinetools"
sdkmanager --licenses
sdkmanager "platform-tools" "platforms;android-37" "build-tools;37.0.0"   # or the latest 37.x that sdkmanager --list shows

cd apps/mobile/android
./gradlew assembleDebug          # app/build/outputs/apk/debug/app-debug.apk
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

Or open it in Android Studio with `npx cap open android` and press Run.

A release build for Google Play (`./gradlew bundleRelease`) needs an upload keystore, set in `android/app/build.gradle` under `signingConfigs`. Keep the keystore and its passwords out of git.

## Icons and splash

Made from the Ticket Z mark. The 1024 px sources are in `resources/`. The generated files are in `ios/App/App/Assets.xcassets` (AppIcon, Splash) and `android/app/src/main/res` (`mipmap-*`, `drawable*/splash.png`, adaptive icon background `#F4B728`).

## Screenshots

`screenshots/` (iPhone 17 simulator, iOS 27.2):

- `ios-home-icon.png`: the app icon on the home screen
- `ios-shell-pay.png`: the payment page inside the app, after Buy on `/o/demo-meetup`
- `ios-shell-pass.png`: a pass (`/p/…`) inside the app
- `ios-shell-prod-before-fix.png`: the prod site in the shell before the safe-area fix
- `pwa-add-to-home.png`, `pwa-standalone-my.png`, `pwa-standalone-pay.png`: the PWA from Safari
