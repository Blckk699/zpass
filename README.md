<p align="center">
  <a href="https://zpass.systm.kz">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/readme/banner-dark.webp">
      <source media="(prefers-color-scheme: light)" srcset="docs/readme/banner-light.webp">
      <img alt="ZPass: private payments and passes on Zcash. Pay in shielded ZEC, get a pass. No name, no email, no sign-up." src="docs/readme/banner-light.webp" width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://zpass.systm.kz"><b>Live demo</b></a> ·
  <a href="https://github.com/Blckk699/zpass/releases/tag/apps-v1.0">Android APK</a> ·
  <a href="https://zpass.systm.kz/privacy-model">Who sees what</a> ·
  <a href="#unstoppable-open-source-challenge">Unstoppable</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#run-it-locally">Run it locally</a>
</p>

<p align="center">
  <img alt="Network: Zcash testnet" src="https://img.shields.io/badge/network-Zcash%20testnet-F4B728?style=flat-square">
  <img alt="Zcash Build Weekend 2026, Challenge I" src="https://img.shields.io/badge/Build%20Weekend-Challenge%20I%20%C2%B7%20Payments-17150F?style=flat-square">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-17150F?style=flat-square"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-17150F?style=flat-square&logo=nextdotjs">
  <img alt="Tests: 338 passing" src="https://img.shields.io/badge/tests-338%20passing-2E7D32?style=flat-square">
  <img alt="Android app: Kotlin + Compose" src="https://img.shields.io/badge/Android-APK-17150F?style=flat-square&logo=android">
  <img alt="iOS app: SwiftUI, App Store soon" src="https://img.shields.io/badge/iOS-SwiftUI%20%C2%B7%20App%20Store%20soon-17150F?style=flat-square&logo=apple">
</p>

**ZPass — private payments and passes on Zcash, no name, no sign-up.** Sell tickets, courses, memberships, stream donations and fundraisers for shielded ZEC. The buyer pays from any Zcash wallet and gets an anonymous **pass**: a key that lives in their browser or phone. They never give an email, a phone number, a name or an account. The money goes straight into the seller's own wallet.

> [!IMPORTANT]
> **Testnet only.** ZPass runs on the Zcash **testnet**; payments are in TAZ, which has no value. The code is not audited. Built for **Zcash Build Weekend 2026 — Challenge I: Payments, Finance & Commerce**.

## Why people use it

- **Just a wallet** — buyers need no email, account or card. Scan a QR, pay, done.
- **Your purchase stays yours** — the seller sees a pass number like `f533 3614 91bc 0975`, not a name.
- **Money straight to the seller** — ZPass only *watches* the seller's wallet with a viewing key. No platform balance, no payout wait.
- **0 % to the platform** — only the Zcash network fee.
- **No list of names** — there is no customer database to leak: the pass key is created on the buyer's device.

## Try it in 60 seconds

1. Open the demo event **[zpass.systm.kz/o/demo-meetup](https://zpass.systm.kz/o/demo-meetup)** and press **Buy a ticket**.
2. Scan the QR with a **testnet** wallet that supports ZIP-321 memos (free TAZ: [faucet.testnet.valargroup.dev](https://faucet.testnet.valargroup.dev)). The page goes **Waiting → Seen** within seconds and **Paid** after one block (about 25 s on this testnet).
3. Your pass appears under **Passes**. Save the backup link: it is the only copy of the key.
4. At the door, the checker's screen shows a QR. Point your phone camera at it: the page signs a one-time challenge and the checker gets a green **admitted** or a red reason (`already_used`, `not_paid`, `wrong_event`, …).

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/readme/01-event.webp" alt="Event page: Zcash Almaty Meetup, 5 000 tenge, about 0.0157 ZEC, Buy a ticket" width="100%"><br><sub><b>1 · Pick</b> — price in tenge and ZEC</sub></td>
    <td align="center" width="25%"><img src="docs/readme/02-paid.webp" alt="Payment page: Paid in block 4 765 546, steps Waiting, Seen, Paid, and the new pass" width="100%"><br><sub><b>2 · Pay</b> — Waiting → Seen → Paid</sub></td>
    <td align="center" width="25%"><img src="docs/readme/03-pass.webp" alt="Pass page: the ticket card with the pass number and instructions for the door" width="100%"><br><sub><b>3 · Keep</b> — the pass lives on your device</sub></td>
    <td align="center" width="25%"><img src="docs/readme/04-stream.webp" alt="Stream donation page: Zcash dev stream, amount in tenge and a message for the stream" width="100%"><br><sub><b>More</b> — stream donations with a message</sub></td>
  </tr>
</table>
<p align="center"><sub>Real screens of <a href="https://zpass.systm.kz">zpass.systm.kz</a> on a phone (testnet).</sub></p>

## What you can sell

| Sell | What the buyer gets | Try it |
|---|---|---|
| 🎟️ **Event tickets** | A pass that enters once; the door screen checks it by signature. Seats are reserved while a quote is live. | [demo-meetup](https://zpass.systm.kz/o/demo-meetup) |
| 🔁 **Memberships** | A pass valid for N days, any number of entries; renew from the pass page with the same key. | [demo-club](https://zpass.systm.kz/o/demo-club) |
| 📚 **Courses & paid reads** | A page, a file or a link that opens after the browser signs a challenge (24 h access session). | [demo-course](https://zpass.systm.kz/o/demo-course) |
| 📺 **Stream donations** | A tip with a message in the encrypted memo, shown as an OBS alert. The stream sees amount and message only. | [demo-stream](https://zpass.systm.kz/s/demo-stream) |
| 🤝 **Fundraisers** | Any amount. Only *your* browser marks "this is your donation" in the public feed; spends are labelled: Raised / Spent / Remaining. | [demo-fundraiser](https://zpass.systm.kz/o/demo-fundraiser) |
| 💬 **Telegram access** | A paid channel or group: the bot checks your pass and sends a one-time invite for your Telegram account. | via the organizer's link |
| 🍕 **Split bills** | An organizer types `@bot 5000 for dinner x4` in any Telegram chat; friends each pay their share in ZEC to the organizer's wallet. | via Telegram |
| 🎁 **Gifts** | Buy a ticket, membership or course as a gift and send a gift card with a claim link. | "Buy as a gift" on the offer page |

Prices are set in **tenge** and paid in **ZEC** at a 20-minute quote. The UI is in **English, Russian and Kazakh**.

## ZPass on your phone

- **Android:** native Kotlin + Jetpack Compose app, [**download the APK**](https://github.com/Blckk699/zpass/releases/tag/apps-v1.0) (≈ 19 MB, testnet only, sideload). Source: [`apps/android-native`](apps/android-native).
- **iPhone:** native SwiftUI app in [`apps/ios-native`](apps/ios-native) — **App Store: coming soon**. Until then, add the site to your Home Screen: it installs as a PWA and opens on *My passes*.
- In the apps the pass key is kept in the phone's secure storage (Keychain / Android Keystore), you buy and pay as on the web, and you get in by scanning the code at the door. Passes move over from the browser with the backup link.
- [`apps/mobile`](apps/mobile) holds the Capacitor shells for iOS and Android that load the live site.

---

## Who it is for, and the problem

To buy a ticket, a course or to donate, people hand over an email, a phone number and a card. Organizers and payment processors pile up databases of personal data that leak and get sold. Donors cannot check whether their money arrived or how it was spent.

ZPass is for **organizers of meetups, clubs, courses, streams and community fundraisers** (our demo persona: an event organizer in Kazakhstan) and for **the people who pay them and want to stay private**.

## How it works

1. The organizer connects their shielded wallet with a **viewing key** (UFVK): ZPass can see payments but can never spend.
2. The organizer creates an **event**, a **course** or a **fundraiser** (a stream page and memberships are variants of these) with a price in tenge.
3. The buyer's browser (or app) generates an **Ed25519 key pair**. The private key stays on the device, plus a backup link whose key part is after `#`, so it never reaches the server.
4. ZPass creates an order with a **fresh shielded address** and shows a **ZIP-321 QR**: the ZEC amount and an encrypted **memo `ZPASS1:<pubkey>`**.
5. The buyer pays from any testnet wallet. The worker reads the organizer's wallet through the viewing key, matches the payment by address, checks the memo and marks the order **paid** after 1 confirmation.
6. The paid order **is the pass**. To use it, the device **signs a one-time challenge** with its private key.

```mermaid
sequenceDiagram
    autonumber
    actor B as Buyer (browser or app)
    participant Z as ZPass server
    participant W as Organizer wallet (zecd, watch-only)
    participant C as Zcash testnet
    actor D as Door screen

    B->>B: Create Ed25519 key pair (private key stays on device)
    B->>Z: Create order with the public key
    Z->>W: getnewaddress
    Z-->>B: ZIP-321 QR: fresh address, amount in ZEC, memo ZPASS1:pubkey
    B->>C: Shielded payment with the encrypted memo
    C-->>W: Payment visible only to the viewing key
    Z->>W: z_listtransactions (worker, every 10 s)
    Z-->>B: awaiting → seen (mempool) → paid (1 confirmation)
    D->>Z: Open a one-time challenge
    D-->>B: Challenge QR on the door screen
    B->>Z: Signature over ZPASS1|checkin|challenge|offer
    Z->>Z: Paid? key matches? signature valid? first entry?
    Z-->>D: Green admitted / red with a reason
```

- **Course or paid read:** "Open" signs an `access` challenge and gets a 24 h access session.
- **Fundraiser:** donations of any amount; the worker also reads the wallet's **outgoing** payments, the organizer labels each spend, and the public page shows Raised / Spent / Remaining.
- **Telegram:** the bot asks the buyer to prove the pass in the browser, then creates a join-request invite that it approves for that Telegram account only.

### What works now

- **Organizer:** account without email (private sign-in link, confirmed), testnet UFVK connection, "Address verified" badge, events / memberships / courses (page, file, link) / fundraisers / stream pages with an OBS alert overlay, door-check link, spending labels, Telegram bot (paid chats, payment requests and split bills).
- **Buyer:** buy → ZIP-321 QR → live `awaiting → seen → paid` → pass with backup link → *My passes*; gifts; optional end-to-end encrypted account (nickname + password + 12-word seed) that syncs passes as a sealed vault.
- Door check-in with single use (or until expiry for memberships), course access, donor self-verification, public spending report.
- Native **Android** app (APK released) and **iOS** app (source, App Store pending), PWA install, Capacitor shells.
- Security hardening: organizer sessions, CSRF guard and security headers; price window with one re-quote, order deadline, seat reservation and donation minimums; body and upload caps, zecd timeouts, rate limits, cleanup jobs.
- UI in **English, Russian and Kazakh**.

---

## Zcash integration

### Why Zcash
Shielded payments let the buyer pay **without revealing who they are** to the public chain, and **memos** let the payment itself carry the pass's public key — encrypted, visible only to the organizer's viewing key. Viewing keys let a service **watch a wallet without being able to spend from it**, so ZPass never touches the money.

### Tools, protocols and services
| What | Used for |
|---|---|
| [zecd](https://github.com/zecrocks/zecd) `v0.11.0-rc1` (Apache-2.0), **fleet mode** | Watch-only wallets registered at runtime from each organizer's UFVK (`createwallet`); JSON-RPC `getnewaddress`, `z_listtransactions`, `z_validateaddress` |
| lightwalletd `testnet.zec.rocks:443` | Chain data for zecd (light client mode) |
| Unified addresses / **UFVK** (ZIP-316) | One fresh shielded address per order; watch-only access |
| **ZIP-321** payment URIs | QR code with address, amount, memo, message |
| **ZIP-302** text memo `ZPASS1:<pubkey_hex>` | Binds the payment to the buyer's pass key (stream messages travel in the memo too) |
| Ed25519 (`@noble/ed25519`; CryptoKit on iOS, BouncyCastle on Android) | Pass keys and challenge signatures (`ZPASS1\|checkin\|<challenge>\|<offer>`) |
| CoinGecko | ZEC/KZT rate for the tenge price (cached, with a fallback rate) |
| Telegram Bot API (optional) | Paid chat access and payment requests |

### Network
**Testnet only.** zecd is configured for testnet ([`infra/zecd`](infra/zecd)), and organizer onboarding rejects mainnet keys and addresses (UFVKs must be `uviewtest1…`).

### What Zcash guarantees vs. what the app enforces
| Guarantee | Comes from |
|---|---|
| The payment's sender, amount and memo are hidden from the public chain | **Zcash** (shielded Orchard/Sapling) |
| Only the viewing-key holder can read incoming payments and memos | **Zcash** (note encryption) |
| ZPass cannot spend the organizer's funds | **Zcash** (a viewing key has no spend authority) |
| Each pass's public key is recorded **in the encrypted memo of a real payment** | **Zcash** + app |
| One order = one address; paid only after 1 confirmation and ≥ 99.9 % of the quote within its price window | **App** (worker) |
| A pass enters an event once; memberships until expiry; course access needs a valid signature | **App** (server + SQLite) |
| An event cannot oversell: a live quote reserves a seat, checked again in the insert transaction | **App** (server + SQLite) |
| A Telegram invite works only for the account that proved the pass | **App** + Telegram (join requests) |
| Price in tenge | **App + CoinGecko** — indicative only, settlement is in ZEC |
| Organizer address badge | **App** checks `z_validateaddress(addr).ismine` on the organizer's wallet |

**Audit trail.** Because the pass key travels in the payment memo, an organizer can independently check with their own wallet (same UFVK) that every pass ZPass issued corresponds to a real payment with that key: the service cannot issue passes nobody paid for.

### Who can see what
| Party | Sees | Does not see |
|---|---|---|
| Public / chain observers | That shielded transactions happened | Sender, receiver, amount, memo |
| Buyer | Their own pass, key, payment | Other buyers |
| Organizer | Incoming payments (amount, time) and pass fingerprints; their outgoing spends | Buyer's name, email, phone, wallet address* |
| Door checker | "Pass #fingerprint valid / rejected" | Anything personal |
| ZPass operator (server) | Organizer's UFVK → all of that wallet's incoming and outgoing payments | Buyer identity (none is collected) |
| Visitors of a fundraiser page | Amount, **day** and fingerprint of each donation; labelled spends | Names, addresses, txids of donations |
| Stream viewers | Amount and message of a donation | Who sent it |
| ZPass operator, buyer accounts (optional) | Nickname, a password verifier, the encrypted vault and its size | The passes inside the vault, the password, the 12-word phrase |
| Telegram (only if you join a chat via the bot) | Your Telegram account and which paid chat you join; ZPass stores the Telegram id ↔ pass link | Your payment |

\* shielded payments do not reveal the sender's address to the receiver. The full model is on [zpass.systm.kz/privacy-model](https://zpass.systm.kz/privacy-model).

### Compared with ZecTix
ZecTix sells Luma tickets for ZEC through CipherPay and **requires an email**. ZPass collects **no personal data from buyers at all**, proves access with a key the buyer holds, and runs **its own watch-only wallet daemon**, so no third-party payment processor sees the payments.

---

## Run it locally

**Prerequisites:** macOS or Linux (tested on macOS 27 / Apple Silicon) · **Node.js 24** + npm · **Docker** with Compose v2 (Docker Desktop, OrbStack or Docker Engine) for zecd · access to `testnet.zec.rocks:443` and `api.coingecko.com` · ~1 GB of disk.

```bash
git clone https://github.com/Blckk699/zpass && cd zpass
npm ci
cp .env.example .env
sed -i.bak "s/^ZECD_RPC_PASSWORD=.*/ZECD_RPC_PASSWORD=$(openssl rand -hex 24)/" .env   # any long random secret
docker compose up -d --build   # zecd on testnet, RPC on 127.0.0.1:18232 only
npm run seed                   # demo organizer wallet + 5 demo offers; prints a private sign-in link ONCE
npm run worker &               # payment sync every 10 s
npm run dev                    # http://localhost:3000  (or: npm run build && npm start)
```

Then open `/o/demo-meetup`, `/o/demo-club`, `/o/demo-course`, `/o/demo-fundraiser` or `/s/demo-stream`. Sign in as the demo organizer with the printed link, or create a new organizer at `/login`. Test funds: TAZ from **[faucet.testnet.valargroup.dev](https://faucet.testnet.valargroup.dev)** (coins from fauzec.com are on a different testnet branch and will not arrive). A 5 000 ₸ ticket costs about 0.016 TAZ.

<details>
<summary><b>Dependencies</b></summary>

Installed by `npm ci`: Next.js 16, React 19, next-intl, Drizzle ORM + better-sqlite3 (native, prebuilt), @noble ed25519/hashes, qrcode, Tailwind CSS 4; dev: Vitest, tsx, TypeScript, ESLint. zecd is built from `infra/zecd` (Docker). The native apps need Xcode 26+ (iOS 18+) or JDK 21 + Android SDK (minSdk 28); see their READMEs.
</details>

<details>
<summary><b>Configuration (<code>.env</code>, never committed)</b></summary>

| Variable | Meaning |
|---|---|
| `ZECD_RPC_USER`, `ZECD_RPC_PASSWORD` | zecd RPC credentials (**secret**, e.g. `<long-random-password>`) |
| `ZECD_RPC_URL` | default `http://127.0.0.1:18232` |
| `ZECD_SERVER` | lightwalletd, default `https://testnet.zec.rocks:443` |
| `ZECD_TIMEOUT_MS` | timeout of one zecd call (default 15 000; `createwallet` gets 120 s) |
| `DEMO_UFVK`, `DEMO_BIRTHDAY` | filled after the first `npm run seed` (testnet viewing key of the demo wallet) |
| `ZPASS_FALLBACK_RATE` | KZT per ZEC if CoinGecko is unreachable |
| `ZCASHME_CLIENT_ID`, `ZPASS_PUBLIC_URL` | optional: "Sign in with Zcash" (disabled, see Limitations) |
| `ZPASS_MAX_ORGANIZERS` | cap on organizers created without an account (default 50) |
| `ZPASS_ORG_QUOTA_MB` | storage per organizer for course files (default 500) |
| `TELEGRAM_BOT_TOKEN` | optional: `<token-from-BotFather>`; run the bot with `npm run bot` |
</details>

<details>
<summary><b>Production deploy</b></summary>

`docker-compose.prod.yml` runs `zecd`, `app` and `worker` behind a Caddy edge proxy; secrets live in `.env.prod` (chmod 600). Step by step: [`infra/deploy/README.md`](infra/deploy/README.md).
</details>

## Testing

```bash
npm test             # Vitest: 32 files, 338 tests
npm run typecheck    # Next route types + tsc
npm run lint         # ESLint
npm run build        # production build
```
**Expected:** all 32 test files / 338 tests pass (payment rule, ZIP-321/memo, signatures, sync, orders, challenges, spends, onboarding, sessions, memberships, streams, Telegram, accounts, paywall, resilience), no type errors, no lint errors, the build succeeds. The native apps have their own tests (`xcodebuild … test`, `./gradlew testDebugUnitTest`) that check keys, signatures and fingerprints against values produced by the web code.

<details>
<summary><b>Reproduce the core demonstration</b></summary>

1. **Buy:** open `/o/demo-meetup` → **Buy a ticket** → `/pay/<orderId>` shows a QR with the ZEC amount, the tenge price and a 20:00 timer.
2. **Pay** the QR from a testnet wallet that supports ZIP-321 memos. Expected: the page moves to **Seen** within seconds (mempool) and to **Paid** after one block (~25 s). To check the payment path without a phone wallet, use the scripted test wallet:
   ```bash
   docker compose --profile test up -d zecd-buyer   # RPC on 127.0.0.1:18233; fund its getnewaddress from the faucet
   npm run pay-test                                 # pays a fresh demo-organizer address with a ZPass memo
   ```
   Expected: the watch-only demo wallet sees the payment with the memo intact, first in the mempool, then confirmed.
3. **Door check-in:** in the dashboard open the event's door-check link on a laptop → scan its QR with the phone that bought the ticket → **green**. Scan again → **red `already_used`**.
4. **Membership:** buy `/o/demo-club` → the pass enters any number of times until it expires; **Renew** adds days with the same key.
5. **Course:** buy `/o/demo-course` → **Open the course** → content opens; in another browser without the pass → refused.
6. **Fundraiser:** donate at `/o/demo-fundraiser` → your row is highlighted in your browser only; "Raised" equals the sum of the feed.
7. **Stream:** donate with a message at `/s/demo-stream` → it appears in *Recent messages* and on the OBS overlay from the dashboard.
8. **Spending:** send a small payment **from** the organizer wallet → it appears in `/dashboard/spends` → attach it to the fundraiser with a label → the public page shows it and recalculates Remaining.
9. **Onboarding:** `/login` → create organizer → save the one-time link → `/dashboard/wallet` → paste a testnet UFVK → paste a testnet address of the same wallet → "Address verified" badge on your offer pages.
</details>

<details>
<summary><b>Repository layout</b></summary>

| Path | What |
|---|---|
| [`src/app`](src/app) | Next.js routes: offer `/o`, stream `/s`, paid read `/r`, pay `/pay`, pass `/p`, door `/check` + `/c`, dashboard, Telegram `/tg`, API |
| [`src/lib`](src/lib) | Core logic: payment rule, ZIP-321/memo protocol, crypto, zecd adapter, sync, orders, challenges, Telegram |
| [`src/db`](src/db), [`drizzle`](drizzle) | SQLite schema (Drizzle) and migrations |
| [`scripts`](scripts) | `seed`, `worker`, `bot`, `pay-test` |
| [`infra`](infra) | zecd image and production deploy |
| [`apps`](apps) | Native iOS (SwiftUI), native Android (Compose), Capacitor shells |
| [`messages`](messages) | UI strings in en / ru / kk |
| [`docs`](docs) | Spec, design decisions, event rules |
</details>

## Unstoppable Open-Source Challenge

We also enter the **Unstoppable Open-Source Challenge**, idea #3 *"Merchant payments"*, with this same repository, commit and demo video. The work is a feature in a fork of the Unstoppable iOS wallet: **Accept Payment** for shielded Zcash. ZPass sells online with no custody; this is the same checkout, built into the seller's own wallet for in-person sales.

<p align="center">
  <img alt="New invoice: POS keypad" src="docs/readme/unstoppable-new.webp" width="30%">
  <img alt="Invoice waiting for payment: ZIP-321 QR" src="docs/readme/unstoppable-pending.webp" width="30%">
  <img alt="Invoice paid" src="docs/readme/unstoppable-paid.webp" width="30%">
</p>
<p align="center"><sub>Real screens of the fork on the iOS simulator, Zcash testnet: keypad → QR → <b>Paid</b>.</sub></p>

The merchant types an amount on a POS keypad (with the ≈ fiat value), adds an optional note and an expiry, and the wallet creates an invoice with a **fresh Orchard address** and a **ZIP-321 URI** whose memo is `INV-<id> <note>`. It shows the QR with Copy and Share, then watches the wallet's **own incoming shielded transactions** and matches them by memo: *Waiting → Payment seen → Paid* (block, time, txid), or *Underpaid* / *Expired*. There is an invoice list with today's total. EN and RU. The model is the same as in ZPass: a ZIP-321 request, a shielded memo, and viewing the incoming payment.

| | |
|---|---|
| **Code (in the fork, not in this repo)** | [Blckk699/unstoppable-wallet-ios](https://github.com/Blckk699/unstoppable-wallet-ios), branch [`feat/merchant-payments`](https://github.com/Blckk699/unstoppable-wallet-ios/tree/feat/merchant-payments) |
| **Pull request** | [Blckk699/unstoppable-wallet-ios#1](https://github.com/Blckk699/unstoppable-wallet-ios/pull/1) |
| **Final commit** | [`fb54bb43591685beaa3df7fde37019145f7ce412`](https://github.com/Blckk699/unstoppable-wallet-ios/commit/fb54bb43591685beaa3df7fde37019145f7ce412) |
| **Feature code** | [`packages/WalletCore/Sources/WalletCore/Modules/MerchantPayments/`](https://github.com/Blckk699/unstoppable-wallet-ios/tree/fb54bb43591685beaa3df7fde37019145f7ce412/packages/WalletCore/Sources/WalletCore/Modules/MerchantPayments) |
| **How to run it** | [`docs/merchant-payments/README.md`](https://github.com/Blckk699/unstoppable-wallet-ios/blob/fb54bb43591685beaa3df7fde37019145f7ce412/docs/merchant-payments/README.md): build the Development scheme, turn on TestNet, create a wallet, Zcash → *Accept Payment* |

**What was verified, honestly.**

- **Live on Zcash testnet** (`testnet.zec.rocks`), in the full app build on the iOS simulator: invoice `INV-X6RKHK` for 0.002 TAZ was paid once, txid `5029b01d95f55d714e8ddad6880a697aa51af4724c7b8fab9b323351c13f5bfa`. It went *Waiting → Payment seen → Paid* at block 4766318. Expiry was also verified live.
- **Unit tests only:** underpaid invoices, top-ups, a late payment after expiry. 27 test cases pass in the app's `AppTests` target.
- **Not tried:** mainnet.

Details and known caveats are in the status section of the fork's README.

## Limitations

**Incomplete / not enabled**
- **"Sign in with Zcash" (zcash.me OIDC) is implemented but disabled.** zcash.me registers client apps only in its own source code, and its profile addresses are **mainnet** while ZPass runs on **testnet**, so the strict binding cannot match a zcash.me address. Organizers use the no-account login and bind a testnet address instead.
- The iOS app is not in the App Store yet (build from source or use the PWA); the Android APK is a sideloaded testnet build.
- Mainnet, refunds, recurring auto-payments and tenge settlement are out of scope.

**Known issues**
- A payment that arrives after the price window is re-priced once; if it no longer covers the order, the order stays `underpaid` and there is no automatic refund.
- Payments to an order's address within its price window are added up, so a second payment can complete an underpaid order, although the UI does not offer top-ups.

**Security and privacy assumptions**
- A pass's key (and its backup link) can be handed to someone else, like a paper ticket.
- **Challenge relay:** a person at the door can forward the challenge QR to a pass holder elsewhere, who signs it remotely — equivalent to lending a ticket.
- The service stores the organizer's UFVK and sees all of that wallet's incoming and outgoing payments. You must trust the operator; self-hosting removes this.
- A donor could be linked to a payment by amount and timing; the public feed shows the **day** only, not the block.
- An organizer can receive or spend from a **second, unregistered wallet**; the spending report only covers the registered UFVK.
- The address badge proves that an address belongs to the registered viewing key, **not who the person is**.
- Joining a chat through the Telegram bot links a Telegram account to a pass on the server.
- Tenge prices are indicative (CoinGecko rate, 20-minute quote, 0.1 % tolerance); settlement is in ZEC.
- **Accounts:** the vault is encrypted in the browser, so a forgotten password **and** a lost 12-word phrase mean the
  passes in it are gone. Whoever holds the database can guess weak passwords offline; Argon2id slows this down, it
  does not prevent it.
- Rate limits are kept in memory per process; the operator's reverse proxy must pass the real client IP.

**Experimental components**
- zecd `0.11.0-rc1` is a pre-release and its fleet mode is experimental.
- Testnet only. The code is **not audited** by a third party; the team ran an internal security review and fixed its
  findings (#63–#66).

---

## Team

| Name | Role |
|---|---|
| Aleksandr (GitHub `Blckk699`) | Team lead, core: architecture, zecd integration, buy flow, pass wallet, challenges, streams, memberships, Telegram bot, app shell, native iOS and Android apps, deploy |
| Nikolay (GitHub `N1kollo`) | Spending report, organizer onboarding, end-to-end encrypted accounts, paid reads, security hardening (sessions, payment rules, Telegram access, resilience), submission |

## Existing work and AI assistance

- **Before Build Weekend:** research and idea selection only. The spec ([docs/ZPass-spec.md](docs/ZPass-spec.md)), design decisions ([docs/ZPass-design.md](docs/ZPass-design.md)) and all code were written during the event (first commit: 19.12.2026, 14:14 Astana time).
- **Team contributions:** everything in this repository except the libraries below; work is tracked in GitHub issues and their pull requests.
- **Reused software:** zecd (Apache-2.0), Next.js, React, next-intl, better-sqlite3, @noble/ed25519, @noble/hashes, qrcode, Tailwind CSS, Vitest, tsx (MIT), Drizzle ORM (Apache-2.0); in the apps: Capacitor (MIT), BouncyCastle (MIT), ZXing (Apache-2.0), CameraX (Apache-2.0) and ML Kit (Google terms); the BIP-39 English wordlist for account phrases.
- **AI assistance:** a significant part of the code, tests, translations, documentation and this README's images was written with **Claude (Anthropic) via Claude Code**, working ticket by ticket under the team's review. The team defined the design and spec, reviewed and merged every pull request, and verified the payment flows on testnet. The demo video was assembled in Remotion with AI help; its English voice-over is synthesized locally with the open Kokoro-82M TTS model (Apache-2.0), and the music is "Future Tech Corporate Commercial" by PaulYudin (Pixabay Content License).

## Submitted version and demo

- **Repository:** https://github.com/Blckk699/zpass
- **Entries:** Zcash Build Weekend **Challenge I (Payments, Finance & Commerce)** with ZPass, and the **Unstoppable Open-Source Challenge** with the Merchant payments feature in the fork (see [above](#unstoppable-open-source-challenge)). Same repository, commit and video for both.
- **Submitted version:** the exact 40-character commit hash of `main` is given in the submission form.
- **Demo video (≤ 3 min, EN):** posted in the Build Weekend Telegram submission topic; link in the submission form.
- **Application URL:** https://zpass.systm.kz (testnet demo server) · **Android APK:** [apps-v1.0](https://github.com/Blckk699/zpass/releases/tag/apps-v1.0)

## License

[MIT](LICENSE) © ZPass team. zecd is Apache-2.0.

<sub>Spec: [docs/ZPass-spec.md](docs/ZPass-spec.md) · Design decisions: [docs/ZPass-design.md](docs/ZPass-design.md) ·
Event rules: [docs/zcash-build-weekend-guide.md](docs/zcash-build-weekend-guide.md) · Contributing: [CONTRIBUTING.md](CONTRIBUTING.md)</sub>
