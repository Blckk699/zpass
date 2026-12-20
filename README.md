# ZPass

**ZPass — private payments and passes on Zcash, no name, no sign-up.** Pay in shielded ZEC, get an anonymous pass. Event tickets with door check-in, paid course access and
verifiable fundraisers — the buyer never gives an email, a phone number, a name or an account.

- **Zcash Build Weekend 2026 — Challenge I: Payments, Finance & Commerce**
- **Network: Zcash testnet only** (TAZ, no real value)
- **License:** [MIT](LICENSE)
- **Live demo:** https://zpass.systm.kz *(public demo server; see [§8](#8-demo-and-submitted-version))*
- **Demo video (≤ 3 min):** *link to the Telegram message — added in the submission form*
- **Submitted version:** the exact commit hash is given in the submission form (`git rev-parse HEAD` of `main`)

---

## 1. Team

| Name | Role |
|---|---|
| Aleksandr (GitHub `Blckk699`) | Team lead, core: architecture, zecd integration, buy flow, pass wallet, challenges, app shell, deploy |
| Nikolay (GitHub `N1kollo`) | Spending report (#9), organizer onboarding (#10), submission (#12) |

---

## 2. Project Description

### The problem
To buy a ticket, a course or to donate, people hand over an email, a phone number and a card. Organizers and
payment processors pile up databases of personal data that leak and get sold. Donors cannot check whether their
money arrived or how it was spent.

### Who it is for
Organizers of meetups, clubs, courses and community fundraisers (our demo persona: an event organizer in
Kazakhstan), and the people who pay them and want to stay private.

### How it works
1. The organizer connects their shielded wallet to ZPass with a **viewing key** (UFVK): ZPass can see payments
   but can never spend.
2. The organizer creates an **event**, a **course** or a **fundraiser** with a price in tenge.
3. The buyer's browser generates an **Ed25519 key pair**. The private key stays in the browser (IndexedDB) plus a
   backup link whose key part is after `#`, so it never reaches the server.
4. ZPass creates an order with a **fresh shielded address** and shows a **ZIP-321 QR code**: amount in ZEC
   (converted from tenge at a 20-minute quote) and an encrypted **memo `ZPASS1:<pubkey>`**.
5. The buyer pays from any testnet wallet. The ZPass worker reads the organizer's wallet through the viewing key,
   matches the payment by address, checks the memo and marks the order **paid** after 1 confirmation.
6. The paid order is the **pass**. To use it, the browser **signs a one-time challenge** with its private key:
   - **Event:** the door checker's screen shows a QR challenge → the guest scans it with their phone → green
     "admitted" or red with a reason (`already_used`, `not_paid`, `wrong_event`, …). Each pass enters once.
   - **Course:** "Open course" signs a challenge → 24 h access session to a page, a file or a hidden link.
   - **Fundraiser:** public feed of donations (amount, day, pass fingerprint — no names, no addresses). The
     donor's own row is highlighted "this is your donation" **only in their browser**.
7. **Spending report:** the worker also reads the wallet's **outgoing** payments. The organizer attaches each
   spend to a fundraiser and labels it; the public page shows Raised / Spent / Remaining.

### What works now
- Organizer: create an account without email (private login link), connect a testnet UFVK, strict address
  binding badge, create events / courses (page, file, link) / fundraisers, door-check link, spending labels.
- Buyer: buy → ZIP-321 QR → `awaiting → seen → paid` live status → pass with backup link → `/my` passes.
- Door check-in with single use, course access, donor self-verification, public spending report.
- UI in **English, Russian and Kazakh**.

---

## 3. Zcash Integration

### Why Zcash
Shielded payments let the buyer pay **without revealing who they are** to the public chain, and **memos** let
the payment itself carry the pass's public key — encrypted, visible only to the organizer's viewing key.
Viewing keys let a service **watch a wallet without being able to spend from it**.

### Tools, protocols and services
| What | Used for |
|---|---|
| [zecd](https://github.com/zecrocks/zecd) `v0.11.0-rc1` (Apache-2.0), **fleet mode** | Watch-only wallets registered at runtime from each organizer's UFVK (`createwallet`), JSON-RPC: `getnewaddress`, `z_listtransactions`, `z_validateaddress` |
| lightwalletd `testnet.zec.rocks:443` | Chain data for zecd (light client mode) |
| Unified addresses / **UFVK** (ZIP-316) | One fresh shielded address per order; watch-only access |
| **ZIP-321** payment URIs | QR code with address, amount, memo, message |
| **ZIP-302** text memo `ZPASS1:<pubkey_hex>` | Binds the payment to the buyer's pass key |
| Ed25519 (`@noble/ed25519`) | Pass keys and challenge signatures (`ZPASS1|checkin|<challenge>|<offer>`) |
| CoinGecko | ZEC/KZT rate for the tenge price (cached, with a fallback rate) |

### What Zcash guarantees vs. what the app enforces
| Guarantee | Comes from |
|---|---|
| The payment's sender, amount and memo are hidden from the public chain | **Zcash** (shielded Orchard/Sapling) |
| Only the viewing-key holder can read incoming payments and memos | **Zcash** (note encryption) |
| ZPass cannot spend the organizer's funds | **Zcash** (a viewing key has no spend authority) |
| Each pass's public key is recorded **in the encrypted memo of a real payment** | **Zcash** + app |
| One order = one address; paid only after 1 confirmation and ≥ 99 % of the quote | **App** (worker) |
| A pass enters an event once; course access needs a valid signature | **App** (server + SQLite) |
| Price in tenge | **App + CoinGecko** — indicative only, settlement is in ZEC |
| Organizer address badge | **App** checks `z_validateaddress(addr).ismine` on the organizer's wallet |

**Audit trail.** Because the pass key travels in the payment memo, an organizer can independently check with their
own wallet (same UFVK) that every pass ZPass issued corresponds to a real payment with that key: the service
cannot issue passes nobody paid for. This answers the event guide's warning that wallet-native orders can be
fabricated by the operator.

### Who can see what
| Party | Sees | Does not see |
|---|---|---|
| Public / chain observers | That shielded transactions happened | Sender, receiver, amount, memo |
| Buyer | Their own pass, key, payment | Other buyers |
| Organizer | Incoming payments (amount, time) and pass fingerprints; their outgoing spends | Buyer's name, email, phone, wallet address* |
| Door checker | "Pass #fingerprint valid / rejected" | Anything personal |
| ZPass operator (server) | Organizer's UFVK → all of that wallet's incoming and outgoing payments | Buyer identity (none is collected) |
| Visitors of a fundraiser page | Amount, **day** and fingerprint of each donation; labelled spends | Names, addresses, txids of donations |

\* shielded payments do not reveal the sender's address to the receiver.

### Network
**Testnet only.** zecd is configured for testnet (`infra/zecd`), and organizer onboarding rejects mainnet keys and addresses (UFVKs must be `uviewtest1…`).

### Comparison with ZecTix
ZecTix sells Luma tickets for ZEC through CipherPay and **requires an email**. ZPass collects **no personal data
from buyers at all**, proves access with a key the buyer holds, and runs **its own watch-only wallet daemon**, so
no third-party payment processor sees the payments.

---

## 4. Installation

### Prerequisites
- macOS or Linux (tested on macOS 27 / Apple Silicon)
- **Node.js 24** and npm
- **Docker** with Compose v2 (Docker Desktop, OrbStack or Docker Engine) — runs zecd
- Internet access to `testnet.zec.rocks:443` and `api.coingecko.com`
- ~1 GB of disk; zecd in light mode syncs from a recent birthday in seconds to minutes

### Dependencies
Installed by `npm ci`: Next.js 16, React 19, next-intl, Drizzle ORM + better-sqlite3 (native, prebuilt), @noble
ed25519/hashes, qrcode, Tailwind CSS 4; dev: Vitest, tsx, TypeScript, ESLint. zecd is built from `infra/zecd`.

### Steps
```bash
git clone https://github.com/Blckk699/zpass && cd zpass
npm ci
cp .env.example .env
# set a long random ZECD_RPC_PASSWORD in .env, e.g.:
sed -i.bak "s/^ZECD_RPC_PASSWORD=.*/ZECD_RPC_PASSWORD=$(openssl rand -hex 24)/" .env
docker compose up -d --build        # zecd on testnet, RPC on 127.0.0.1:18232 only
```

---

## 5. Running the Project

### Configuration (`.env`, never committed)
| Variable | Meaning |
|---|---|
| `ZECD_RPC_USER`, `ZECD_RPC_PASSWORD` | zecd RPC credentials (**secret**) |
| `ZECD_RPC_URL` | default `http://127.0.0.1:18232` |
| `ZECD_SERVER` | lightwalletd, default `https://testnet.zec.rocks:443` |
| `DEMO_UFVK`, `DEMO_BIRTHDAY` | filled after the first `npm run seed` (testnet viewing key of the demo wallet) |
| `ZPASS_FALLBACK_RATE` | KZT per ZEC if CoinGecko is unreachable |
| `ZCASHME_CLIENT_ID`, `ZPASS_PUBLIC_URL` | optional: "Sign in with Zcash" (see Limitations) |
| `ZPASS_MAX_ORGANIZERS` | optional cap on organizers without an account (default 50) |

### Commands
```bash
npm run seed       # demo organizer wallet + 3 demo offers; prints a private admin link ONCE
npm run worker &   # payment sync every 10 s
npm run dev        # http://localhost:3000  (or: npm run build && npm start)
```
- Organizer dashboard: open the printed `http://localhost:3000/dashboard?k=<token>` once, or create a new
  organizer at `/login` → "Create organizer without account".
- Demo offers: `/o/demo-meetup` (event), `/o/demo-course` (course), `/o/demo-fundraiser` (fundraiser).

### Test funds
Get TAZ from **https://faucet.testnet.valargroup.dev** (0.125 TAZ / day / IP). Coins from fauzec.com are on a
different testnet branch and will not arrive. A ticket of 5 000 ₸ costs about 0.016 TAZ.

---

## 6. Testing

### Automated
```bash
npm test             # Vitest: payment rule, ZIP-321/memo, signatures, sync, orders, challenges, spends, onboarding, OIDC
npm run typecheck    # Next route types + tsc
npx next build       # production build
```
Expected: all test files pass, no type errors, build succeeds.

### Reproduce the core demonstration
1. **Buy:** open `/o/demo-meetup` → **Buy ticket** → `/pay/<orderId>` shows a QR with the ZEC amount, tenge
   price and a 20:00 timer.
2. **Pay** the QR from a testnet wallet that supports ZIP-321 memos. Expected: the order page moves to
   **"payment seen"** within seconds (mempool) and to **paid** after one block (~25 s on this testnet).
   To check the payment path without a phone wallet, use the scripted test wallet:
   ```bash
   docker compose --profile test up -d zecd-buyer      # RPC on 127.0.0.1:18233; fund its getnewaddress from the faucet
   npm run pay-test                                    # pays a fresh demo-organizer address with a ZPass memo
   ```
   Expected: the watch-only demo wallet sees the payment with the memo intact, first in the mempool, then confirmed.
3. **Door check-in:** in the dashboard open the event's door-check link on a laptop → scan its QR with the phone
   that bought the ticket → **green**. Scan again → **red `already_used`**.
4. **Course:** buy `/o/demo-course` → **Open course** → content opens; in another browser without the pass → refused.
5. **Fundraiser:** donate any amount at `/o/demo-fundraiser` → your row is highlighted in your browser only;
   "Raised" equals the sum of the feed.
6. **Spending:** send a small payment **from** the organizer wallet → it appears in `/dashboard/spends` → attach it
   to the fundraiser with a label → the public page shows it and recalculates Remaining.
7. **Onboarding:** `/login` → create organizer → save the one-time link → `/dashboard/wallet` → paste a testnet
   UFVK → paste a testnet address of the same wallet → "Address verified" badge on your offer pages.

---

## 7. Limitations

**Incomplete / not enabled**
- **"Sign in with Zcash" (zcash.me OIDC) is implemented but disabled.** zcash.me registers client apps only in its
  own source code, and its profile addresses are **mainnet** while ZPass runs on **testnet**, so the strict binding
  cannot match a zcash.me address. Organizers use the no-account login and bind a testnet address instead.
- Mainnet, refunds, top-ups, recurring payments, tenge settlement and native mobile apps are out of scope.

**Security and privacy assumptions**
- A pass's key (and its backup link) can be handed to someone else, like a paper ticket.
- **Challenge relay:** a person at the door can forward the challenge QR to a pass holder elsewhere, who signs it
  remotely — equivalent to lending a ticket.
- The service stores the organizer's UFVK and sees all of that wallet's incoming and outgoing payments. You must
  trust the operator; self-hosting removes this.
- A donor could be linked to a payment by amount and timing; the public feed shows the **day** only, not the block.
- An organizer can receive or spend from a **second, unregistered wallet**; the spending report only covers the
  registered UFVK.
- The address badge proves that an address belongs to the registered viewing key, **not who the person is**.
- Tenge prices are indicative (CoinGecko rate, 20-minute quote, 1 % tolerance); settlement is in ZEC.
- Orders started before an event sold out still count, so an event can slightly oversell.
- A second payment to an order's address is counted and can turn `underpaid` into `paid`, although the UI does not
  offer top-ups.

**Experimental components**
- zecd `0.11.0-rc1` is a pre-release and its fleet mode is experimental.
- Testnet only. The code is **not audited**.

---

## 8. Demo and submitted version
- **Repository:** https://github.com/Blckk699/zpass
- **Submitted version:** exact commit hash in the submission form.
- **Demo video (≤ 3 min, EN):** posted in the Build Weekend Telegram submission topic; link in the form.
- **Application URL:** https://zpass.systm.kz (testnet demo server).

---

## 9. Existing work and AI assistance
- **Before Build Weekend:** research and idea selection only. The spec
  ([docs/ZPass-spec.md](docs/ZPass-spec.md)), design decisions ([docs/ZPass-design.md](docs/ZPass-design.md))
  and all code were written during the event (first commit: 19.12.2026, 14:14 Astana time).
- **Team contributions:** everything in this repository except the libraries below; work is tracked in GitHub
  issues #1–#12 and their pull requests.
- **Reused software:** zecd (Apache-2.0), Next.js, React, next-intl, better-sqlite3, @noble/ed25519,
  @noble/hashes, qrcode, Tailwind CSS, Vitest, tsx (MIT), Drizzle ORM (Apache-2.0).
- **AI assistance:** a significant part of the code, tests, translations and documentation was written with
  **Claude (Anthropic) via Claude Code**, working ticket by ticket under the team's review. The team defined the
  design and spec, reviewed and merged every pull request, and verified the payment flows on testnet.

---

Spec: [docs/ZPass-spec.md](docs/ZPass-spec.md) · Design decisions: [docs/ZPass-design.md](docs/ZPass-design.md) ·
Event rules: [docs/zcash-build-weekend-guide.md](docs/zcash-build-weekend-guide.md) · Contributing: [CONTRIBUTING.md](CONTRIBUTING.md)
