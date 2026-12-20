# ZPass UI primitives (design v2 base, v3 on top)

## v4 polish (on top of v3)

- **Logo**: "Ticket Z", two ticket stubs joined by a diagonal, with notch bites and gold perforation ticks. `LogoMark`
  in `@/components/art` takes the text colour; the path constants `MARK_Z`, `MARK_PERF`, `MARK_NOTCHES` feed
  `src/app/icon.svg`, `apple-icon.tsx`, `opengraph-image.tsx` and `public/logo.svg`.
- **Type**: the display face is **Onest 800** (headlines, wordmark, step numbers), replacing Unbounded, which has no
  Kazakh letters and fell back to a system serif in `kk`. Body stays Golos Text. Display sizes are 64/42/28 px.
- **Price**: `PriceBlock` leads with the ZEC amount (mono) and puts tenge under it.
- New classes: `zp-trust` (tick row under the hero), `zp-more` + `zp-more__card` (four small use cards), `zp-get`
  (offer page "what you get" block, used with `zp-block--* zp-case`), `zp-flow--stack` (steps as a vertical list),
  `zp-mock` (mock stream frame with a sample alert), `zp-foot__brand` / `zp-foot__nav`.

## Design v3 (what changed over v2)

v2 below is still the base for anatomy, tokens and component props. v3 moves away from its restraint:

- **Accent**: Zcash gold (`--accent` #F4B728, ink text on it) is the action colour. `Button variant="primary"` is gold
  with a soft lower lip; inside a gold block it turns ink by itself. `variant="ink"` is the second strong action.
  The "yours" mark stays gold.
- **Blocks**: `zp-block` (radius 28–36, padding 24–40) with `zp-block--accent` (gold), `zp-block--ink`,
  `zp-block--green`. Each block re-scopes the role tokens (`--text`, `--text-muted`, `--surface`, `--line`,
  status colours), so `text-text-muted`, `Status`, `Note`, buttons and fields inside adapt with no extra classes.
  Text on blocks is tinted from the block hue and passes AA. Do not nest blocks.
- **Panels and centring**: `zp-panel` is the tonal block for a form, a buy column or an empty state (`zp-panel--side`
  for a side column); `zp-center` centres a 40rem column; `zp-split` is two equal columns from `lg`. A page never
  leaves a narrow column pinned left with an empty half: centre it or put something useful in the second column
  (see `OrganizerPitch` on /dashboard and /login).
- **Type** (superseded by v4 above): Unbounded 700 for display sizes and the wordmark (`text-display-*`, `zp-display`), Golos Text for
  everything else, JetBrains Mono for ZEC, pass numbers, addresses. Display sizes are 60/38/26 px.
- **Fields** are boxed (1 px `line-strong`, radius 12, gold focus ring). `AmountInput` keeps its underline.
- **The pass** (`zp-pass`) is an ink ticket with a perforation above the number; the last group is gold.
- **Objects**: `@/components/art` has `Ticket3D` (landing hero), `TicketStack`, `Coin`, `CoinStack`, `Shield`,
  `Padlock`, `LogoMark`. Drawn in SVG/CSS, no image files. Decorative unless given `label`. Motion is one slow
  float on the hero pass, off under `prefers-reduced-motion`.
- Other new classes: `zp-tag` (gold type pill on the offer page), `zp-flow` / `zp-flow--sm` (three numbered steps),
  `zp-ticks` + `zp-tick` (check list), `zp-pills`, `zp-bento` + `zp-case` (landing offer blocks),
  `zp-figs--tiles` (dashboard figures), `zp-foot`.
- Dark theme: the ground and ink blocks get darker tones; gold and green blocks stay as they are.

## Design v2 (base)

Building blocks for restyling feature screens to `docs/design/README.md`. Read its "Direction" first:
one ground + one tonal step, **no cards, outlines, pills or shadows**, one ink primary button per screen,
gold only for "this is yours", status = 6 px dot + word, Golos Text everywhere, JetBrains Mono only for ZEC
amounts, pass numbers, addresses, txids (never for ₸ or Kazakh text).

Import from `@/components/ui` (barrel) or the file directly. All are server-compatible except
`AmountInput` and `Countdown` (`"use client"`). Each takes `className` for layout tweaks.

## Tokens (Tailwind utilities from `src/app/globals.css`)

- Colour: `bg-bg`, `bg-surface`, `bg-surface-strong`, `border-line`, `border-line-strong`, `text-text`,
  `text-text-muted`, `bg-action`/`text-action-ink`, `text-accent-text`, `bg-accent` (the gold mark only),
  `text-success`, `text-warning`, `text-danger`, `bg-signal-admit`, `bg-signal-deny`, `text-signal-ink`,
  `bg-qr-plate`, `text-qr-ink`.
- Type (size + line height + weight + tracking in one class, responsive variants work):
  `text-display-xl|lg|md`, `text-title-lg|md|sm`, `text-body-lg|body|body-strong|body-sm`, `text-label`,
  `text-caption`, `text-signal`; mono: add `font-mono` with `text-amount-xl|pass|amount|code`.
  Plain classes `t-display-md`, `t-code`, … exist too (no responsive variants).
- Radius `rounded-sm|md|lg` (4/8/12), `shadow-overlay` (toast and menus only), easing `ease-out`.
- Layout: `zp-container` (1120 px + 48 px margins on desktop, 24 px gutters on phones), `zp-narrow`
  (440 px buyer column: /pay, /p, /c, /course), `zp-cols` (12-col grid from `lg`, one column below; use
  `lg:col-span-7` for content, `lg:col-start-9 lg:col-span-4` for the side column), `zp-sec` (section with h2).
- Legacy (v1) classes still render but are restyled: `.btn-primary` = ink button, `.btn-secondary` = text
  button, `.card` = no box at all. `text-muted`, `border-border`, `text-accent-strong`, `bg-background`,
  `text-foreground` are aliases. **Migrate away from them** — and delete `border`, `ring`, `shadow`,
  `rounded-full` pills, tinted callouts and icons in buttons/headings as you go.

Other CSS classes available without a component (see globals.css §5): `zp-steps` (PaymentStepper:
`<ol class="zp-steps"><li class="is-done|is-current|is-paid|is-warn">`), `zp-pass` / `zp-pass__body` /
`zp-pass__title` / `zp-pass__sub` / `zp-pass__no` / `zp-pass--ghost` (PassCard anatomy), `zp-qrplate
zp-qrplate--bare` (QR on the page in light, on a white plate in dark — automatic), `zp-copyrow`
(masked link on an underline), `zp-amt` (amount + small ₸ line, right-aligned), `zp-figs`/`zp-fig`
(three figures in a row), `zp-bar` (4 px bar: `<div class="zp-bar"><span style="width:33%"/></div>`),
`zp-who` (who-sees-what table), `zp-signal` / `zp-signal--deny` / `zp-signal--phone` (door full-bleed),
`zp-prose` (course text), `zp-skel` (skeleton line), `zp-chips`/`zp-chip`, `zp-tabs`/`zp-tab`
(`aria-selected`), `zp-menu`.

## Components

| Component | README section | Props |
|---|---|---|
| `Button` | Button | `variant?: "primary" \| "default" \| "text"` (default `"default"` = tonal), `size?: "sm" \| "md" \| "lg"` (md), `block?`, `loading?` (keeps width, spinner + "…", disables, `aria-busy`), + all `<button>` props (`type` defaults to `"button"`) |
| `ButtonLink` | Button | same look on a link: `href`, `external?`, `variant`, `size`, `block` + `<a>` props. `zcash:` / `https:` hrefs render a plain `<a>` |
| `buttonClass(opts)` | Button | the class string, for custom elements (e.g. a `<label>` acting as a button) |
| `Status` | Status | `kind: "awaiting" \| "seen" \| "paid" \| "underpaid" \| "expired" \| "verified" \| "warning" \| "danger" \| "testnet"`, `children` (the word). `seen` pulses; `testnet` is a muted mono word without a dot |
| `Kind` | Status ("not a status") | `children`: the offer type or any plain muted label, no dot |
| `Note` | Note | `tone?: "note" \| "alert"` (alert = one warning sentence, `role=alert`), `as?: "p" \| "div"`, `id?`, `children` |
| `Surface` | Surface | `variant?: "block" \| "well"` (block = the one tonal block, radius 12, padding 24; well = mono code sample), `as?`, `aria-label?` |
| `PassNumber` | PassNumber | `value` (fingerprint from `fingerprint()`, any spacing), `size?: "sm" \| "lg" \| "signal"` (13/20 rows, 22/28 pass block, 32/40 white on door), `own?` + `ownLabel?` (gold mark + "Your pass"/"Your donation" above the number) |
| `YoursMark` | PassNumber | `children`: 8 px gold square + words in `accent-text` (use alone in a feed row) |
| `passGroups(v)`, `formatPassNumber(v)` | PassNumber | `"3766 1418 5395 cd8c"` helpers |
| `Field` | Field | `label`, `hint?`, `error?` (replaces hint, turns underline red), `id?`, `children: (p) => control` — spread `p` (id, aria-describedby, aria-invalid) on the control |
| `Input` | Field | `mono?` + `<input>` props (17/26 underline, focus = 2 px ink) |
| `Textarea` | Field | `mono?` (UFVK variant) + `<textarea>` props; grows with content |
| `Select` | Field | `<select>` props + `<option>` children; native, chevron-down at right |
| `Checkbox` | Choice | `children` (label) + `<input type=checkbox>` props (`checked`, `onChange`, …); whole row is the target |
| `AmountInput` (client) | AmountInput | `label`, `value` (digits string), `onChange(digits)`, `kztPerZec?` (shows `≈ 0.00950917 ZEC`), `presets?` (≤3 chips), `min?`, `error?`, `hint?`, `locale?`, `name?` |
| `PriceBlock` | PriceBlock | `kzt` (formatted, e.g. `formatKzt()`), `zec?` (`"0.01584862"`, no unit), `size?: "bar" \| "lg"` |
| `BuyBar` | PriceBlock | `price` (a `<PriceBlock/>`), `children` (the one primary button). Sticky at the bottom with a hairline; phones only (`lg:hidden` it) |
| `Countdown` (client) | Countdown | `endsAt` (epoch ms), `total` (seconds, for the line), `label` (with `{s}`), `onDone?` |
| `EmptyState` | EmptyState | `code?` ("404"), `title`, `body?`, `actions?` (a primary `ButtonLink` + ≤1 text one), `fill?` (anchor to bottom), `as?: "h1" \| "h2"` |
| `Table` | Table | `<table>` props; frameless; mark cells `className="num"` (right, mono) / `"act"` (text-link actions) |
| `Facts` | OfferHeader | `items: {label, value, key?}[]`, `split?` (right-aligned values) — the two-column fact list |
| `Rows` | PassRow / DonationRow / SpendRow | `<ul>` with hairlines between `<li>` rows (14 px padding), `flush?` |
| `Toast` | Toast | `children`, `action?: {label, onClick}`, `error?` — presentational, fixed bottom centre; caller owns the 4 s timer |
| `Icon` | Icons | `name: "check" \| "x" \| "chevron-right" \| "chevron-down" \| "arrow" \| "back" \| "external" \| "copy" \| "share" \| "download"`, `size?: "sm" \| "md" \| "signal"`, `label?` (else aria-hidden) |
| `Spinner` | Motion | `label?` — 16 px, only while signing / loading |
| `Logo` | Logo | `href?` (null = no link), `size?: "md" \| "lg"` |
| `cx(...)` | — | className joiner |

Shell helpers: `formatKzt(amount, locale)` → `5 000 ₸` (thin no-break spaces) and `formatZec(n)` → 8 decimals,
in `src/components/shell/format.ts`. Shared copy (system errors, toasts, order status words) is in the
`common` namespace: `common.system.*`, `common.status.*`.

## Snippets

```tsx
import { Button, ButtonLink, Status, Kind, Note, PassNumber, Field, Input, EmptyState, Rows, Facts } from "@/components/ui";

// one primary per screen, full width on phones
<Button variant="primary" size="lg" block loading={busy} onClick={buy}>{t("buyTicket")}</Button>
<ButtonLink href={zip321} variant="primary" size="lg" block>{t("openInWallet")}</ButtonLink>
<Button variant="text" onClick={copy}>{t("copyRequest")}</Button>

// status words, never pills
<Status kind="paid">{t("paid")}</Status>   <Status kind="seen">{t("confirming")}</Status>

// the pass block (PassCard): the only tonal block on the screen
<article className="zp-pass">
  <div className="zp-pass__body"><Kind>{type}</Kind><p className="zp-pass__title">{title}</p><p className="zp-pass__sub">{when}</p></div>
  <div className="zp-pass__no"><PassNumber value={fp} size="lg" own ownLabel={t("yourPass")} /><Status kind="paid">{t("paid")}</Status></div>
</article>

// a field: label + underline + hint
<Field label={t("title")} hint={t("titleHint")} error={err && t("titleError")}>
  {(p) => <Input {...p} name="title" required />}
</Field>

// a list of rows with hairlines
<Rows>{rows.map((r) => <li key={r.id}><span className="flex-1">{r.title}</span><Status kind="paid">…</Status></li>)}</Rows>

// empty / error pages
<EmptyState fill code="404" title={t("notFound")} body={t("notFoundBody")}
  actions={<ButtonLink href="/" variant="primary" size="lg">{t("home")}</ButtonLink>} />
```

Accessibility: every status is a word (the dot repeats it), touch targets ≥ 44 px (buttons and text
buttons are 44 px tall by default), focus = 2 px ink outline (automatic), `prefers-reduced-motion` stops all
animation globally.
