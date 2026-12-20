# Working on ZPass (agents and humans)

Read first: `docs/ZPass-spec.md` (what to build), `docs/zcash-build-weekend-guide.md` (event rules), `AGENTS.md` (Next.js 16 — read `node_modules/next/dist/docs/` before writing Next code; APIs differ from older versions: `params` are Promises, `PageProps<'/route'>` / `RouteContext<'/route'>` globals, `proxy.ts` instead of middleware).

## Ground rules
- **Testnet only.** Never put keys, seeds, UFVKs or `.env` contents in git, logs, screenshots or the video.
- One ticket = one branch = one PR into `main`. Touch **only the files your ticket owns** (table below). If you need a change in a core file, write it in your PR description instead of editing it.
- `npm test` and `npx tsc --noEmit` must pass. Add tests for your logic.
- UI strings go through next-intl. Each ticket owns its own namespace files `messages/{en,ru,kk}/<namespace>.json` — create all three (RU/KZ may be English placeholders until translated).
- Privacy: no email/phone/name of buyers anywhere; don't log IPs together with order ids, pubkeys or challenge ids.

## Stack facts
- DB: SQLite + Drizzle. Schema `src/db/schema.ts` (core-owned), migrations in `drizzle/` (`npm run db:generate` — core PRs only). Use `getDb()` from `src/db`.
- zecd: `src/lib/zecd.ts` adapter. Local dev: `docker compose up -d`, `npm run seed`. Per-wallet RPC path `/wallet/<name>`. Receive entries include `address`, `memoStr`, `confirmations`, `pool`.
- Wire formats: `src/lib/protocol.ts` (memo `ZPASS1:<pubkey>`, ZIP-321, fingerprint, challenge message). Keys: `src/lib/crypto.ts`. Payment rule: `src/lib/payment.ts`.
- Browser pass storage: `src/lib/pass-store.ts` (IndexedDB: `savePass`, `getPass`, `listPasses`, `getPassesForOffer`).
- i18n: cookie `zpass_locale` (`en` | `ru` | `kk`), no URL prefix. Server: `getTranslations("ns")`; client: `useTranslations("ns")`.
- Blocks ≈ 25 s on testnet; payments are visible in the mempool within seconds.

## Ownership
| Ticket | Owns (create/edit) | i18n namespace |
|---|---|---|
| core foundation | `src/db/**`, `drizzle/**`, `src/lib/{protocol,crypto,payment,zecd,ids,pass-store}.ts`, `src/i18n/**`, `next.config.ts`, this file | `common` |
| #2 buy flow | `src/lib/{orders,sync,rates}.ts`, `src/app/api/orders/**`, `src/app/pay/**`, `src/components/pay/**`, `scripts/{worker,seed-demo}.ts`, compose service `worker` | `pay` |
| #3 pass wallet | `src/lib/pass-backup.ts`, `src/app/p/**`, `src/app/my/**`, `src/components/pass/**` | `pass` |
| #4 challenges | `src/lib/challenges.ts`, `src/app/api/challenges/**`, `src/app/c/**`, `src/components/challenge/**` | `challenge` |
| #5 shell | `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/o/**`, `src/app/dashboard/{layout,page}.tsx`, `src/app/api/locale/**`, `src/lib/session.ts`, `src/components/shell/**`, slot placeholders in `src/components/slots/**` (created once, then owned by domains) | `shell`, `offer`, `dashboard` |
| #6 events | `src/components/slots/EventSlot.tsx`, `src/app/check/**`, `src/app/dashboard/new/event/**` | `event` |
| #7 courses | `src/components/slots/CourseSlot.tsx`, `src/app/course/**`, `src/app/api/offers/[id]/content/**`, `src/app/dashboard/new/course/**` | `course` |
| #8 fundraisers | `src/components/slots/FundraiserSlot.tsx`, `src/app/api/fundraisers/**`, `src/app/dashboard/new/fundraiser/**` | `fundraiser` |
| #9 spending | `src/components/slots/SpendingSlot.tsx`, `src/app/dashboard/spends/**`, `src/app/api/spends/**` | `spends` |
| #10 onboarding | `src/app/login/**`, `src/app/api/auth/**`, `src/app/api/organizer/**`, `src/app/dashboard/wallet/**` | `onboarding` |
| #11 deploy | `infra/deploy/**`, `docker-compose.prod.yml`, `Caddyfile` | — |

## Contracts between tickets
**Orders (#2)**
- `POST /api/orders` body `{ offerId, pubkey, amountKzt? }` (`amountKzt` only for fundraisers) → `{ orderId, address, amountKzt, rateKzt, quoteZat, quoteZec, uri, expiresAt }`. Refuses sold-out events, unknown offers, bad pubkeys.
- `GET /api/orders/:id` → `{ id, offerId, status, amountKzt, quoteZat, receivedZat, expiresAt, txid, blockHeight, fingerprint, memoPubkeyMatch }` (never the pubkey itself, never the address of other orders). Calling it triggers a lazy sync of that organizer's wallet if the last sync is older than ~5 s.
- `src/lib/sync.ts` exports `syncOrganizer(organizerId)` and `syncAll()`: recomputes every order of the organizer from `z_listtransactions` with `evaluatePayment` (status can move `underpaid → paid`), and upserts outgoing `send` entries into `spends` (without labels).
- Purchase UI (`/pay/<orderId>`) is reached from the offer page buy button, which calls a shared client helper `startPurchase(offerId, amountKzt?)` exported from `src/components/pay/startPurchase.ts`: generates the key, `savePass`, `POST /api/orders`, then navigates to `/pay/<orderId>`.

**Challenges (#4)** — the purpose-specific effects live here, domains only build UI:
- `POST /api/challenges` `{ offerId, purpose: "checkin" | "access", checkerToken? }` (`checkin` requires the event's checker token in the body) → `{ id, expiresAt }`.
- `GET /api/challenges/:id` → `{ status, rejectReason?, fingerprint? }` (for the checker screen).
- `POST /api/challenges/:id/respond` `{ orderId, pubkey, sig }` → `{ ok, reason? }`. On `checkin` it inserts into `checkins` (second use → `already_used`). On `access` it creates an `access_sessions` row and sets the httpOnly cookie `zpass_access` (24 h).
- Reasons: `not_paid`, `already_used`, `bad_signature`, `wrong_event`, `expired`, `unknown_order`.
- `src/lib/challenges.ts` exports `hasAccess(offerId, cookieToken)` for #7.
- `/c/<challengeId>` signs with the pass for that offer from IndexedDB; if none → "pass not found in this browser, open your backup link" screen.

**Shell (#5)**
- `/o/<slug>` loads the offer and renders `<EventSlot offer>`, `<CourseSlot offer>` or `<FundraiserSlot offer>` (+ `<SpendingSlot offer>` under fundraisers). Slot props: `{ offer: OfferPublic }` (no secrets).
- Organizer session: `src/lib/session.ts` `getOrganizer()` (server) reads the session cookie (`__Host-zpass_org` over HTTPS, `zpass_org` in dev); `/login/link#k=<token>` signs in after a confirmation (#64), the token is stored only as a hash.
- Dashboard links to `/dashboard/new/{event,course,fundraiser}` and `/dashboard/spends`, `/dashboard/wallet` (owned by domains; placeholders until then).
