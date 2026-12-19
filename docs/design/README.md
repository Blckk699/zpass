# ZPass design system and mockups

Design only. Nothing in this folder is applied to the app: no changes to `src/`, `messages/` or `globals.css`. Builders implement from it, ticket by ticket.

- **Design system** (tokens, 29 components with live previews, brand rules): https://claude.ai/artifact/DK5aQgUE5oGiiAZ5Xc7J5t
- **Screens** (72 artboards: every screen and state, phone + desktop/tablet, RU with EN/KZ variants, dark theme, video storyboard): https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ

Both are private to the owner until shared from their page on claude.ai.

Contents: [Visual direction](#visual-direction-a-ticket-with-no-name-on-it) · [Brand and voice](#brand) · [Colour](#colour) · [Typography](#typography) · [Spacing, shape, motion](#spacing-shape-elevation) · [Components](#components) · [Screens](#screens) · [Implementation](#implementation-handoff) · [Accessibility](#accessibility-checklist) · [Storyboard](#demo-video-storyboard) · [First changes](#ten-changes-to-make-first) · [Copy deck](#copy-deck-en--ru--kz)

## Visual direction: a ticket with no name on it

Three ideas hold the system together.

1. **The pass is an object.** A navy ticket with a tear line and a gold-and-sky ornament. It looks the same on the landing page, after payment, in “My passes” and in the video. People should recognise it the way they recognise a boarding pass.
2. **The fingerprint is a pattern, not a hex string.** Each pass has an ornament generated from its fingerprint, with the four-fold symmetry of Kazakh ою-өрнек. A checker, a donor and an organizer can say “same pass” at a glance, and the hex stays next to it for anyone who wants to verify.
3. **Paper, ink, gold, sky.** Warm paper surfaces and deep ink text keep long explanations calm. Zcash gold is spent on the one action per screen and on the pass. Sky blue marks links, verified addresses and “payment seen”. Green and red appear only as answers: paid, admitted, denied.

What it avoids: neon on black, gradients, glass, coin imagery, lock-and-hacker clichés. Privacy here is shown as a table of who sees what, with the limits written down.

## Brand

**Name.** ZPass: capital Z, capital P, one word. Not “Zpass”, “ZPASS” or “Z-Pass”. In Russian and Kazakh text the name stays in Latin letters and is not declined.

**Vocabulary.** One word per thing, in every language:

| Thing | EN | RU | KZ |
|---|---|---|---|
| Pass | pass | пропуск | рұқсат |
| Fingerprint | pass no. / fingerprint | № пропуска / отпечаток | рұқсат № / таңба |
| Backup link | backup link | ссылка-бэкап | сақтық сілтеме |
| Door checker | checker | контролёр | бақылаушы |
| Offer | event / course / fundraiser | событие / курс / сбор | іс-шара / курс / жинау |
| Organizer | organizer | организатор | ұйымдастырушы |

“Shielded”, “memo”, “ZEC”, “testnet/тестнет” and “UFVK” are not translated.

**Logo.** See the Logo component: a gold ticket stub with an ink Z, wordmark in Geologica 700. The TESTNET badge is part of the lockup until mainnet.

## Voice and tone

ZPass speaks like a calm person at a registration desk: short, concrete, never dramatic. It explains privacy with facts and is honest about limits.

| Principle | Do | Do not |
|---|---|---|
| Say what happens | “Платёж виден. Ждём блок” / “Payment seen. Waiting for a block” | “Обработка транзакции…” |
| Name the thing by what people see | “ссылка-бэкап”, “пропуск”, “контролёр” | “приватный ключ Ed25519”, “challenge”, “nonce” |
| Give the next step | “Откройте ссылку-бэкап в этом браузере и отсканируйте код снова.” | “Ошибка: ключ не найден (404)” |
| Privacy without paranoia | “Без аккаунта и почты.” / “No account, no email.” | “Вас никто не отследит”, “100% анонимно” |
| Honest limits | “Любой, у кого есть ссылка, сможет пройти по вашему пропуску. Берегите её как бумажный билет.” | hiding that the service holds the organizer's viewing key |
| Respectful address | Russian “вы” (lower case), Kazakh “сіз”, English “you” | “ты”, slang, crypto jargon (“HODL”, “to the moon”) |
| Calm endings | full stop | exclamation marks (one exception: “Добро пожаловать!” at the door) |

**Numbers.** Tenge: `5 000 ₸`, thin no-break space as the thousands separator, sign after the number. ZEC: always 8 decimals with a point, `0.01584862 ZEC`, in the mono face. Converted figures start with “≈”. Fingerprints: 16 hex characters in groups of four, lower case: `3766 1418 5395 cd8c`. Dates on public feeds show the day only.

**Sentence case everywhere**, including buttons and headings. No all-caps except the TESTNET badge.

## Colour

Roles, not hues: components name a role (`surface`, `text-muted`, `status-paid`), and the role resolves per theme. Light is the default and the theme the demo is recorded in; dark is the same system at night, not an inversion.

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | #F6F4EF | #0A1622 | Page background. Warm paper in light, night navy in dark. |
| `surface` | #FFFFFF | #111F2D | Cards, sheets, inputs, the QR plate. |
| `surface-raised` | #FFFFFF | #182A3A | Popovers, toasts, sticky bars (pair with shadow-2). |
| `surface-sunken` | #ECE8DF | #0C1924 | Wells: code, fingerprint chips, table header, skeletons. |
| `border` | #DAD5C8 | #25384A | Hairlines and card outlines (decorative, not a control boundary). |
| `border-strong` | #7D786B | #667E96 | Input and control outlines. 3:1 against bg and surface. |
| `text` | #0E2233 | #EDF1F5 | Primary text and icons. Ink navy. |
| `text-muted` | #4A5868 | #A2B3C4 | Secondary text, captions, placeholders that must stay readable. |
| `accent` | #F4B728 | #F4B728 | Zcash gold. Primary button fill, pass ornament, focus of the brand. Never as text on light. |
| `accent-hover` | #E3A50F | #FFCB52 | Primary button hover / pressed. |
| `accent-edge` | #A87400 | #F4B728 | 1px inset edge of the gold button so its boundary reaches 3:1 on light surfaces. |
| `accent-ink` | #1B1400 | #1B1400 | Text and icons on accent fill. |
| `accent-text` | #7A5200 | #F4B728 | Gold used as text or icon on bg/surface. |
| `accent-soft` | #FBEFCC | #2B2410 | Tint: "this is you" row, backup box, selected chip. |
| `info` | #0B5C9E | #7CC0F2 | Sky blue. Links, verified badge, "payment seen", focus ring. |
| `info-soft` | #DCEBF8 | #0F2A42 | Tint behind info content. |
| `success` | #146C43 | #4FCB8D | Paid, admitted, verified-on-chain text and icons. |
| `success-soft` | #DCF1E4 | #0F2E20 | Tint behind success content. |
| `warning` | #9A4A00 | #FFA35C | Underpaid, unverified binding, "save your backup". |
| `warning-soft` | #FBE7D3 | #33200F | Tint behind warning content. |
| `danger` | #B42318 | #FF8A80 | Denied, destructive, validation errors. |
| `danger-soft` | #FBE3E0 | #391512 | Tint behind danger content. |
| `neutral-soft` | #E6E2D8 | #1B2C3B | Expired quote, disabled fills, awaiting state. |
| `pass` | #0E2233 | #182A3A | Pass card body. Navy in both themes so a pass always looks like the same object. |
| `pass-ink` | #F6F4EF | #EDF1F5 | Text on pass card. |
| `pass-muted` | #A9B8C6 | #A2B3C4 | Secondary text on pass card. |
| `orn-sky` | #7CC0F2 | #7CC0F2 | Second colour of the fingerprint ornament (with accent). Same in both themes. |
| `orn-ground` | #0A1A28 | #0A1A28 | Ornament tile ground on the pass card. |
| `qr-plate` | #FFFFFF | #FFFFFF | QR plate. White in both themes so wallets can scan it. |
| `qr-ink` | #0E2233 | #0E2233 | QR modules and text on the QR plate. |
| `signal-admit` | #126B41 | #126B41 | Checker full-screen "admitted" field. Same in both themes. |
| `signal-deny` | #A81E14 | #A81E14 | Checker full-screen "denied" field. Same in both themes. |
| `signal-ink` | #FFFFFF | #FFFFFF | Text on signal fields. |
| `status-awaiting` | → text-muted | → text-muted | Payment status: waiting for a payment. |
| `status-seen` | → info | → info | Payment status: seen in mempool, waiting for a block. |
| `status-paid` | → success | → success | Payment status: confirmed, pass issued. |
| `status-underpaid` | → warning | → warning | Payment status: confirmed but below the price. |
| `status-expired` | → text-muted | → text-muted | Quote expired (order still payable at the current rate). |

**Rules.**
- Gold (`accent`) is a fill, never text on light surfaces. For gold text or icons use `accent-text`.
- One primary (gold) button per screen. The backup link box is the only gold-tinted container.
- Status is never colour alone: every status has an icon and a word. Admitted/denied also differ in shape (circle + check, square + cross + hatch bands).
- The QR plate is white with ink modules in both themes.
- The pass card and the checker signal fields keep the same colours in both themes.

### Payment status

| Status | Token | Icon | RU label |
|---|---|---|---|
| awaiting | `status-awaiting` (neutral) | hourglass / pulsing dot | Ждём платёж |
| seen | `status-seen` (info) | clock / spinner | Платёж виден |
| paid | `status-paid` (success) | check | Оплачено |
| underpaid | `status-underpaid` (warning) | alert | Недоплата |
| quote expired | `status-expired` (neutral) | hourglass | Фиксация цены закончилась |

### Contrast (WCAG 2.2 AA)

Computed from the token values. Text needs 4.5:1; large text, control boundaries and focus rings need 3:1.

| Pair | Tokens | Light | Dark | Required |
|---|---|---|---|---|
| Body text on page | `text` on `bg` | 14.75 | 16.08 | 4.5:1 |
| Body text on card | `text` on `surface` | 16.21 | 14.71 | 4.5:1 |
| Text in wells | `text` on `surface-sunken` | 13.26 | 15.68 | 4.5:1 |
| Secondary text on page | `text-muted` on `bg` | 6.62 | 8.50 | 4.5:1 |
| Secondary text on card | `text-muted` on `surface` | 7.27 | 7.78 | 4.5:1 |
| Secondary text in wells | `text-muted` on `surface-sunken` | 5.95 | 8.29 | 4.5:1 |
| Expired / awaiting chip | `text-muted` on `neutral-soft` | 5.62 | 6.65 | 4.5:1 |
| Primary button label | `accent-ink` on `accent` | 10.16 | 10.16 | 4.5:1 |
| Primary button label, hover | `accent-ink` on `accent-hover` | 8.42 | 12.14 | 4.5:1 |
| Gold text on page | `accent-text` on `bg` | 6.30 | 10.12 | 4.5:1 |
| Gold text on card | `accent-text` on `surface` | 6.92 | 9.26 | 4.5:1 |
| Gold text on gold tint | `accent-text` on `accent-soft` | 6.04 | 8.55 | 4.5:1 |
| Text on "this is you" row | `text` on `accent-soft` | 14.14 | 13.58 | 4.5:1 |
| Link on page | `info` on `bg` | 6.29 | 9.28 | 4.5:1 |
| Link on card | `info` on `surface` | 6.91 | 8.49 | 4.5:1 |
| Info badge | `info` on `info-soft` | 5.69 | 7.47 | 4.5:1 |
| Success text on card | `success` on `surface` | 6.45 | 8.16 | 4.5:1 |
| Paid badge | `success` on `success-soft` | 5.45 | 7.16 | 4.5:1 |
| Success text on page | `success` on `bg` | 5.87 | 8.92 | 4.5:1 |
| Warning text on card | `warning` on `surface` | 6.26 | 8.46 | 4.5:1 |
| Underpaid badge | `warning` on `warning-soft` | 5.21 | 7.86 | 4.5:1 |
| Warning text on page | `warning` on `bg` | 5.70 | 9.25 | 4.5:1 |
| Error text on card | `danger` on `surface` | 6.57 | 7.31 | 4.5:1 |
| Denied badge | `danger` on `danger-soft` | 5.37 | 7.13 | 4.5:1 |
| Error text on page | `danger` on `bg` | 5.98 | 7.99 | 4.5:1 |
| Pass title | `pass-ink` on `pass` | 14.75 | 12.93 | 4.5:1 |
| Pass secondary text | `pass-muted` on `pass` | 8.00 | 6.83 | 4.5:1 |
| Ornament on pass | `accent` on `pass` | 8.99 | 8.14 | 3:1 |
| Ornament gold on tile | `accent` on `orn-ground` | 9.78 | 9.78 | 3:1 |
| Ornament sky on tile | `orn-sky` on `orn-ground` | 8.96 | 8.96 | 3:1 |
| QR modules on plate | `qr-ink` on `qr-plate` | 16.21 | 16.21 | 4.5:1 |
| Checker admitted text | `signal-ink` on `signal-admit` | 6.55 | 6.55 | 4.5:1 |
| Checker denied text | `signal-ink` on `signal-deny` | 7.34 | 7.34 | 4.5:1 |
| Input outline on page | `border-strong` on `bg` | 4.00 | 4.34 | 3:1 |
| Input outline on card | `border-strong` on `surface` | 4.40 | 3.97 | 3:1 |
| Focus ring on page | `info` on `bg` | 6.29 | 9.28 | 3:1 |
| Primary button boundary on page | `accent-edge` on `bg` | 3.70 | 10.12 | 3:1 |
| Primary button boundary on card | `accent-edge` on `surface` | 4.07 | 9.26 | 3:1 |

The gold fill itself is 1.6:1 against paper, so the primary button carries a 1 px inset `accent-edge` (3.7:1) and an ink label at 10.2:1.

## Typography

| Role | Face | Why |
|---|---|---|
| Display | **Geologica** 600/700/800 | A sturdy geometric sans with real Cyrillic and Kazakh letterforms; reads at 88 px on a door screen and at 20 px in a card title. |
| Text and UI | **Golos Text** 400/500/600/700 | Drawn for Cyrillic first; even rhythm in long Kazakh words; clear at 12–13 px. |
| Mono | **JetBrains Mono** 400/500/600 | Amounts, fingerprints, addresses, txids. Slashed zero, digits that do not dance. |

All three are open-source (OFL) and on Google Fonts. Geologica and Golos Text cover the Kazakh letters ә ғ қ ң ө ұ ү һ і and the tenge sign ₸ (checked against the font files). JetBrains Mono does not cover Kazakh, which is fine: mono is used only for hex, digits and Latin. **Never set ₸ or Kazakh text in mono.**

**Display · Geologica**

| Style | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|
| `t-display-xl` | 56 / 60 | 700 | -0.02em | Desktop landing hero only. |
| `t-display-lg` | 40 / 44 | 700 | -0.02em | Desktop page titles, checker headline on phone. |
| `t-display-md` | 30 / 36 | 700 | -0.015em | Mobile hero, offer title on desktop, big ₸ price. |
| `t-title-lg` | 24 / 30 | 600 | -0.01em | Offer title on mobile, section titles on desktop. |
| `t-title-md` | 20 / 26 | 600 | -0.005em | Card titles, section titles on mobile. |
| `t-signal` | 88 / 88 | 800 | -0.03em | Checker result word on tablet. Nothing else uses it. |

**Text · Golos Text**

| Style | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|
| `t-title-sm` | 17 / 24 | 600 | 0 | List row titles, dialog titles. |
| `t-body-lg` | 17 / 26 | 400 | 0 | Lead paragraphs, course prose. |
| `t-body` | 15 / 22 | 400 | 0 | Default UI text. |
| `t-body-strong` | 15 / 22 | 600 | 0 | Emphasis inside body, button labels. |
| `t-body-sm` | 13 / 18 | 400 | 0 | Hints, meta rows, table cells. |
| `t-label` | 13 / 16 | 600 | 0.01em | Field labels, badges, stepper labels. Sentence case, never all caps. |
| `t-caption` | 12 / 16 | 500 | 0.01em | Legal notes, timestamps. Minimum size in the system. |

**Mono · JetBrains Mono**

| Style | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|
| `t-amount-xl` | 30 / 36 | 600 | -0.02em | The ZEC amount to send on /pay. |
| `t-amount` | 15 / 22 | 500 | 0 | ZEC amounts in rows and tables. |
| `t-code` | 13 / 20 | 400 | 0 | Fingerprints, addresses, txids, backup link. |

**Rules.**
- Minimum text size 12 px; body 15 px; inputs 16 px (stops iOS zoom).
- Headings use `text-wrap: balance`; running text stays under 65 characters per line.
- Digits are tabular everywhere (`font-feature-settings: "tnum"`).
- Design for Kazakh: labels are 20–40% longer than Russian. Buttons and badges grow in height and wrap; nothing truncates except mono strings (addresses, links), which truncate in the middle or at the end with “…”.
- Sentence case; no all-caps; no letter-spaced Cyrillic.

## Spacing, shape, elevation

**Spacing** is a 4 px scale: `space-1` 4, `space-2` 8, `space-3` 12, `space-4` 16, `space-5` 20, `space-6` 24, `space-8` 32, `space-10` 40, `space-12` 48, `space-16` 64, `space-24` 96. Page gutter is 16 px on phones and 32 px from `bp-md`. Siblings are spaced with `gap`, never per-element margins.

**Radius:** `radius-xs` 6, `radius-sm` 10, `radius-md` 14, `radius-lg` 20, `radius-xl` 28, `radius-pill` pill. Small things are tighter (inputs 10), containers softer (cards 14, pass 20).

**Elevation.** Three shadows: `shadow-1` resting chips and selected segments, `shadow-2` things that float (pass card, buy bar, desktop purchase card), `shadow-3` modals and toasts. Cards at rest use a hairline (`border`), not a shadow.

**Sizes.** Controls 36 / 44 / 52 px; 44 px is also the minimum touch target. Buyer flows (/pay, /p, /c, /course) sit in a single 480 px column on every screen size. Desktop content maxes out at 1120 px.

**Breakpoints:** `bp-sm` 480px (Large phones: nav labels appear); `bp-md` 768px (Tablet: two-column offer page, checker landscape); `bp-lg` 1024px (Laptop: dashboard table layout); `bp-xl` 1280px (Desktop: max container).

**Z-index:** `z-sticky` 100, `z-header` 200, `z-overlay` 300, `z-modal` 400, `z-toast` 500, `z-signal` 600.

## Motion

Motion confirms a state change; it never decorates.

| Token | Value | Use |
|---|---|---|
| `dur-fast` | 120ms | Hover, press, focus ring. |
| `dur-base` | 200ms | Badges, toasts, accordions. |
| `dur-slow` | 360ms | Status step change, pass reveal. |
| `dur-signal` | 160ms | Checker screen flip. Fast on purpose: the door queue is waiting. |
| `ease-out` | cubic-bezier(0.2, 0, 0, 1) | Entering and state changes. |
| `ease-in-out` | cubic-bezier(0.4, 0, 0.2, 1) | Looping progress (countdown ring, awaiting pulse). |

- Hover and press: `dur-fast`. Press scales to 0.98.
- Status step, pass reveal: `dur-slow` `ease-out`, 12 px rise + fade.
- Waiting states: a spinner (0.8 s linear) and a pulsing dot (1.4 s). No skeleton shimmer.
- Checker flip: `dur-signal`, a cut with a short fade. The queue is waiting.
- **Reduced motion:** all animations and transitions are removed (`prefers-reduced-motion: reduce`); spinners become static rings with the text carrying the state; the countdown ring steps once a second.

## Iconography

24-grid stroke icons, 1.75 px, round caps, `currentColor` (Lucide-compatible). Fixed meanings: ticket = event or pass, book = course, heart = fundraiser, shield-check = verified, key = backup link, eye / eye-off = sees / does not see, door = check-in. No emoji. See the Icons component.

## Components

All component styles are one stylesheet, `components/bundle.css` in the design system (class prefix `zp-`, token variables only). The table is the inventory; exact anatomy, sizes and states follow.

| Component | Group | What it is | Maps to |
|---|---|---|---|
| Logo | Brand | The ZPass mark is a gold ticket stub with an ink Z; the wordmark is “ZPass” in Geologica 700. | src/components/shell/Header.tsx (#5), src/app/favicon.ico |
| Ornament | Brand | The fingerprint ornament turns a pass fingerprint (8 bytes) into a 7×7 symmetric pattern, so people compare shapes, not hex. | new: src/lib/ornament.ts + src/components/shell/Ornament.tsx (core/#5); used by #2 #3 #4 #6 #8 |
| Icons | Brand | Icons are 24-grid stroke icons, 1.75 px stroke, round caps and joins, drawn in currentColor. | lucide-react (to add) or inline SVG |
| Button | Actions | Buttons come in primary (gold), ink, secondary, ghost and danger, in three heights: 36, 44 and 52 px. | src/app/globals.css (.btn-primary, .btn-secondary → these), all tickets |
| LanguageSwitcher | Actions | The language switcher is a three-way segmented control on desktop and a compact globe button on phones. | src/components/shell/LanguageSwitcher.tsx (#5) |
| Field | Forms | A field is a label, a control and one line of hint or error; controls are 44 px tall with 16 px text. | dashboard forms: #6 #7 #8 #9 #10; /p restore field (#3) |
| AmountInput | Forms | The amount input takes tenge in large display type and shows the live ZEC equivalent on the right. | src/components/slots/FundraiserDonate.tsx (#8), dashboard/new/* price fields |
| Choice | Forms | Segmented controls pick one of two to four options; checkboxes confirm a statement. | dashboard/new/course (#7), /pay paid state (#2) |
| Badge | Status | Badges label state in a pill with an icon and a word, never by colour alone. | src/components/pass/StatusBadge.tsx (#3), offer header (#5), dashboard (#5) |
| PaymentStepper | Status | The payment stepper shows three steps, waiting, seen and paid, with a status bar that says what is happening now. | src/components/pay/PayScreen.tsx (#2) |
| Callout | Status | Callouts are inline notes with an icon: neutral, info, warning, danger and success. | all tickets |
| Toast | Status | Toasts confirm a copy or report a transient failure at the bottom of the screen for four seconds. | src/components/pass/BackupLinkBox.tsx (#3), src/components/pay/PayScreen.tsx (#2) |
| PriceBlock | Payment | The price block shows the tenge price large and the ZEC equivalent in mono beneath it. | src/components/slots/BuyButton.tsx (#5), src/components/pay/PayScreen.tsx (#2) |
| QrPayment | Payment | The QR payment block holds the exact amount, the ZIP-321 QR code, the quote timer and the two wallet actions. | src/components/pay/PayScreen.tsx (#2) |
| PassCard | Pass | The pass card is a navy ticket with the fingerprint ornament, the offer title, a tear line and the pass number. | src/components/pass/PassView.tsx (#3); reused by /pay paid (#2) and landing (#5) |
| PassRow | Pass | A pass row lists one pass in “My passes”: ornament, title, type and fingerprint, status. | src/components/pass/MyPasses.tsx (#3) |
| BackupLinkBox | Pass | The backup link box is the one gold-tinted box on a screen: it asks the buyer to save the link that restores the pass. | src/components/pass/BackupLinkBox.tsx (#3), shown by #2 on paid |
| ChallengeResult | Door | The challenge result is what the guest sees on their own phone after scanning: full-bleed green or red, or a calm card for recoverable cases. | src/components/challenge/ChallengeResponder.tsx, src/app/c/[challengeId]/page.tsx (#4) |
| CheckerSignal | Door | The checker signal fills the whole door screen with one word, green or red, readable from three metres. | src/app/check/** (#6) |
| CountdownRing | Door | The countdown ring shows how long the current door code lives; the code rotates every 45 seconds. | src/app/check/** (#6) |
| FundTotals | Fundraiser | Fund totals show raised, spent and remaining in ZEC with tenge beneath, over one bar split into spent and remaining. | src/components/slots/FundraiserSlot.tsx (#8), src/components/slots/SpendingSlot.tsx (#9) |
| DonationRow | Fundraiser | A donation row shows one incoming payment: ornament, fingerprint, day and amount; your own row is highlighted in gold. | src/components/slots/FundraiserSlot.tsx (#8) |
| SpendRow | Fundraiser | A spend row shows one outgoing payment of the organizer: description, block, transaction and amount. | src/components/slots/SpendingSlot.tsx, src/app/dashboard/spends/** (#9) |
| Header | Layout | The header carries the logo, the TESTNET badge, “My passes”, the organizer link and the language switcher. | src/components/shell/Header.tsx, Footer.tsx (#5) |
| OfferHeader | Layout | The offer header introduces an event, course or fundraiser: cover band, type, title, organizer with the verified badge, and facts. | src/app/o/[slug]/page.tsx (#5), slots: EventSlot (#6), CourseSlot (#7), FundraiserSlot (#8) |
| Card | Layout | Cards group related content on a white surface with a hairline; raised cards float above the page. | replaces .card in src/app/globals.css |
| Table | Layout | Tables are for the organizer on a laptop: orders, offers and spends. | src/app/dashboard/page.tsx (#5), dashboard/spends (#9) |
| EmptyState | Layout | Empty states and error pages explain what is missing and offer one or two ways forward. | src/app/o/[slug]/not-found.tsx (#5), src/components/pass/MyPasses.tsx (#3), error.tsx |
| WhoSeesWhat | Layout | The privacy explainer is a table of six parties with what each one sees and does not see. | src/app/page.tsx (#5), README “Zcash Integration” (#12) |

### Logo

The ZPass mark is a gold ticket stub with an ink Z; the wordmark is “ZPass” in Geologica 700.

**Anatomy.** Mark: 32×32 viewBox, rounded square (r 4) with two half-round notches (r 3.5) at mid-height on the left and right edges, fill `accent` (#F4B728 in both themes). The Z is three strokes, 3.2 units thick, fill ink `#0E2233` in both themes. Wordmark: “ZPass”, capital Z and P, Geologica 700, tracking −0.02em, colour `text`.

**Sizes.** Header: mark 28 px, wordmark 20/24, gap `space-2`. Large: mark 56 px, wordmark 44/48, gap `space-4`. Favicon: mark only, 16 and 32 px.

**Clear space.** Half the mark's height on every side. The TESTNET badge sits `space-2` to the right of the wordmark and counts as part of the lockup until mainnet.

**Do not** recolour the mark, set the wordmark in another face, write “Zpass”/“ZPASS”, or place the mark on `accent` fills. On `pass`/ink grounds switch the wordmark to `pass-ink`; the mark stays as is.

**Assets.** `assets/Logos/zpass-mark.svg`, `zpass-lockup.svg`, `zpass-lockup-on-ink.svg`.

**Maps to.** src/components/shell/Header.tsx (#5), src/app/favicon.ico.

### Ornament

The fingerprint ornament turns a pass fingerprint (8 bytes) into a 7×7 symmetric pattern, so people compare shapes, not hex.

**Why.** A fingerprint is the only public identity of a pass. A checker, a donor and an organizer must be able to say “same pass” at a glance. The pattern borrows the four-fold symmetry of Kazakh ornament (ою-өрнек) without quoting any specific motif.

**Algorithm (deterministic, implement once in `src/lib/ornament.ts`).** Input: fingerprint bytes `b0…b7`.
1. Grid 7×7 cells of 10 units in an 80×80 viewBox, 5 units of padding. Only the top-left 4×4 quadrant is computed; it is mirrored horizontally, vertically and both.
2. Cell `i = row*4 + col` is on when bit `15−i` of `(b0<<8)|b1` is set. The centre cell (3,3) is always on.
3. Shape of cell `i`: two bits from `b2…b5` (cell 0 = top two bits of `b2`): 0 rounded square (8×8, r 1.6), 1 circle (r 4), 2 leaf rounded on top-left and bottom-right, 3 leaf rounded on top-right and bottom-left. Cells in row 3 or column 3 use only square or circle (`shape & 1`); the centre is a circle.
4. Colour of cell `i`: bit `15−i` of `(b6<<8)|b7`: 0 → `accent` gold, 1 → sky `#7CC0F2`.
5. Tile background `pass`; corner radius 22% of the tile side.

**Sizes.** 84 (pass card), 72 (checker result), 56 (guest phone), 48 (list rows), 44 (order header), 36 (feed), 28 (tables). Below 28 px do not render it.

**Always pair** the ornament with the hex fingerprint in `t-code` (`3766 1418 5395 cd8c`, groups of four). `role="img"`, `aria-label="Узор пропуска 3766 1418 5395 cd8c"`.

**Ghost** (`.zp-orn--ghost`): placeholder when the key is not in this browser or the list is empty.

**Cover band.** Offers have no photos (nothing to upload, nothing to leak). The cover is 6 tiles (12 on desktop) seeded by a hash of the offer slug, 112 px tall on phones, 200 px with `radius-lg` on desktop.

**Maps to.** new: src/lib/ornament.ts + src/components/shell/Ornament.tsx (core/#5); used by #2 #3 #4 #6 #8.

### Icons

Icons are 24-grid stroke icons, 1.75 px stroke, round caps and joins, drawn in currentColor.

**Style.** 24×24 viewBox, stroke 1.75 (2 at 16 px, 1.5 at 44 px), round caps and joins, no fills. Any icon set with these traits fits: Lucide is the closest drop-in (`lucide-react`, `strokeWidth={1.75}`).

**Sizes.** 16 inside badges and small buttons, 20 default (buttons, rows, callouts), 28 in card heads, 44 inside result circles, 88 on the checker screen (stroke 3).

**Meaning is fixed.** ticket = event/pass, book = course, heart = fundraiser, shield-check = verified address, key = backup link, eye / eye-off = sees / does not see, door = check-in, hourglass = waiting or expired, alert = underpaid or warning.

**Rules.** Icons never carry meaning alone: there is always a text label, or an `aria-label` on icon-only buttons. Decorative icons get `aria-hidden="true"`. No emoji anywhere in the interface.

**Maps to.** lucide-react (to add) or inline SVG.

### Button

Buttons come in primary (gold), ink, secondary, ghost and danger, in three heights: 36, 44 and 52 px.

**Variants.** Primary: fill `accent`, label `accent-ink`, 1 px inset `accent-edge`. One per screen. Ink: fill `text`, label `bg`; the strong action inside a gold-tinted box (backup link) and “Open door check”. Secondary: fill `surface`, 1 px inset `border-strong`. Ghost: text `info`, no fill. Danger: text and outline `danger`.

**Sizes.** sm: min-height 36, 13/16 semibold, padding 8×12 (desktop tables only). md: min-height 44, 15/20 semibold, padding 10×20, radius `radius-sm`. lg: min-height 52, 17/22, padding 12×24, radius `radius-md` (the main action on phones). Icon 20 px, gap `space-2`, icon before label.

**States.** Hover: `accent-hover` (primary), `surface-sunken` (secondary), `info-soft` (ghost). Active: scale 0.98, `dur-fast`. Focus-visible: 3 px outline `info`, offset 2. Disabled: fill `neutral-soft`, label `text-muted`, no border, `aria-disabled`. Loading: label hidden, 18 px spinner, width unchanged, `aria-busy="true"`.

**Long strings.** Height is a minimum, not fixed: labels wrap to two lines centred. Never truncate a button label. Block buttons (`.zp-btn--block`) fill the column on phones.

**Do not** put two primary buttons side by side, or use gold for anything destructive.

**Maps to.** src/app/globals.css (.btn-primary, .btn-secondary → these), all tickets.

### LanguageSwitcher

The language switcher is a three-way segmented control on desktop and a compact globe button on phones.

**Codes.** EN, RU, KZ (the locale id is `kk`, the label is KZ because that is what people in Kazakhstan read on switches).

**Desktop (≥ `bp-sm`).** Pill container `surface-sunken`, padding 3; items min 40×38, 13/16 semibold; selected item `surface` with `shadow-1`. `role="group"`, `aria-label` = “Language / Язык / Тіл”, selected item `aria-pressed="true"`.

**Phone.** One 56×38 pill button with a 16 px globe and the current code; opens a bottom sheet with full language names (English, Русский, Қазақша), 44 px rows, a check on the current one. See the “Sys-Toasts” artboard.

**Behaviour.** Switching never loses page state: the pay page keeps polling, forms keep their values.

**Maps to.** src/components/shell/LanguageSwitcher.tsx (#5).

### Field

A field is a label, a control and one line of hint or error; controls are 44 px tall with 16 px text.

**Anatomy.** Label (`t-label`, above, always visible: no placeholder-only fields) → control → hint (`t-body-sm`, `text-muted`) or error (13/18 medium, `danger`, 16 px alert icon). Gap 6 px. Error replaces the hint.

**Control.** Min-height 44, padding 10×12, radius `radius-sm`, fill `surface`, 1 px inset `border-strong`. Text 16/22 (16 px stops iOS zoom). Mono variant (`t-code`) for keys, addresses and links, with `word-break: break-all`.

**States.** Hover: 1.5 px inset `text`. Focus: 3 px outline `info`, offset 2. Error: 2 px inset `danger`, `aria-invalid="true"`, error text linked with `aria-describedby`. Disabled: fill `neutral-soft`, text `text-muted`, no outline.

**Errors say what to do.** “Укажите хотя бы 1 место”, not “Неверное значение”. Validate on blur and on submit, never while typing.

**Select.** Native `<select>` with a 20 px chevron at the right, 12 px inset.

**Maps to.** dashboard forms: #6 #7 #8 #9 #10; /p restore field (#3).

### AmountInput

The amount input takes tenge in large display type and shows the live ZEC equivalent on the right.

**Anatomy.** Container min-height 64, padding 0×16, radius `radius-md`, 1 px inset `border-strong`. Number: Geologica 700 30/36, `inputmode="numeric"`. Unit “₸” in the same type, `text-muted`, right after the number (not at the far edge). Right side: “≈ 0.00950917 ZEC” in mono 13/18, `text-muted`, two lines, right-aligned.

**Formatting.** Group thousands with a narrow no-break space: `5 000 ₸`, `12 000 ₸`. The ₸ sign follows the number after a no-break space. ZEC always shows 8 decimals with a point. Recalculate ZEC on every keystroke from the cached rate.

**Quick amounts.** Chips: min-height 44, pill, 15/20 semibold; selected chip `accent-soft` with a 2 px `accent-text` outline. Selecting a chip fills the input.

**States.** Focus: 3 px outline `info`. Error: 2 px inset `danger` plus message below. Used for donations (#8) and, read-only in spirit, for price fields in organizer forms.

**Maps to.** src/components/slots/FundraiserDonate.tsx (#8), dashboard/new/* price fields.

### Choice

Segmented controls pick one of two to four options; checkboxes confirm a statement.

**Segmented.** Container `surface-sunken`, padding 3, radius `radius-sm`; items min-height 38, 13/16 semibold, optional 16 px icon; selected item `surface` + `shadow-1`. Use `role="radiogroup"` with `role="radio"` items and arrow-key movement. On phones it may wrap to full-width rows.

**Checkbox.** Box 22×22, radius `radius-xs`, 1.5 px inset `border-strong`; checked: fill `text`, 16 px check in `bg`. Label 15/22 to the right, gap `space-3`; the whole row is the hit area (min 44 px). Use a real `<input type="checkbox">` visually replaced.

**Maps to.** dashboard/new/course (#7), /pay paid state (#2).

### Badge

Badges label state in a pill with an icon and a word, never by colour alone.

**Anatomy.** Min-height 24, padding 3×10, pill, 13/16 semibold, optional 16 px icon with a 5 px gap. Fill is the role's `-soft` token, text the role colour (all pairs ≥ 5.2:1).

**Payment status mapping.** awaiting → neutral + hourglass; seen → info + clock; paid → success + check; underpaid → warning + alert; expired → neutral + hourglass. The same mapping drives the stepper and the pass card.

**Verified organizer.** `info` badge with shield-check: “Адрес подтверждён”. Shown next to the organizer name on offer pages only when `address_verified = 1`. No badge otherwise: absence is the signal, do not show a red “unverified” mark to buyers.

**Testnet.** Mono 11/14, tracking 0.06em, outline, radius `radius-xs`. Sits beside the logo on every page. It is the one place where capitals are allowed.

**Long strings.** A badge may wrap to two lines inside narrow columns; it never truncates.

**Maps to.** src/components/pass/StatusBadge.tsx (#3), offer header (#5), dashboard (#5).

### PaymentStepper

The payment stepper shows three steps, waiting, seen and paid, with a status bar that says what is happening now.

**Anatomy.** Three nodes (28 px circles) joined by a 2 px line, labels 12/15 semibold under each node, centred. Below it a status bar: 20 px spinner or 28 px icon, a 15/22 semibold line and a 13/18 muted line, padding 12×16, radius `radius-md`.

**States.**
| Order status | Step 1 | Step 2 | Step 3 | Status bar |
|---|---|---|---|---|
| awaiting | current (`info`, pulsing dot) | 2 | 3 | neutral, spinner: “Ждём ваш платёж” |
| seen | done (ink, check) | current | 3 | `info-soft`: “Платёж виден. Ждём блок” |
| paid | done | done | `success` fill, check | `success-soft`: “Оплачено. Пропуск готов” + block and amount |
| underpaid | done | done | `warning` outline, alert, label “Недоплата” | `warning-soft`: received X of Y |
| quote expired | as awaiting | | | neutral, hourglass: “Фиксация цены закончилась” |

**Behaviour.** The status bar is `role="status"` (polite live region): each change is announced once. Step change animates the connecting line over `dur-slow`; with reduced motion it switches instantly. Never show a percentage or a fake progress bar for confirmations: one block is one step.

**Timing copy.** “Около 30 секунд” for the block wait (testnet blocks are about 25 s).

**Maps to.** src/components/pay/PayScreen.tsx (#2).

### Callout

Callouts are inline notes with an icon: neutral, info, warning, danger and success.

**Anatomy.** Padding 12×16, radius `radius-md`, fill = role `-soft` token, text `text` 13/18, 20 px icon in the role colour aligned to the first line, gap `space-3`. Optional bold lead-in and one inline link.

**When.** Neutral: explanations (memo, testnet, limits). Info: privacy facts and verified binding. Warning: things the person should act on (underpaid, unlabelled spend, binding failed). Danger: failures that block the task. Success: confirmations that stay on screen; for transient ones use a toast.

**Rules.** One or two sentences. No left colour stripe, no close button. `role="alert"` only for danger that appears after an action; the rest are plain text.

**Maps to.** all tickets.

### Toast

Toasts confirm a copy or report a transient failure at the bottom of the screen for four seconds.

**Anatomy.** Min-height 48, padding 12×16, radius `radius-md`, fill `text`, label `bg` 15/20 semibold, 20 px icon, `shadow-3`. Error: fill `danger`. Optional one action (32 px outline button).

**Placement.** Bottom centre, 16 px above the safe area on phones (above the buy bar when present); bottom left with 24 px insets on desktop. Max width 358 px. `z-toast`.

**Behaviour.** Enter: fade + 8 px rise over `dur-base` `ease-out`; leave after 4 s (errors stay until dismissed or resolved). `role="status"` for confirmations, `role="alert"` for errors. One toast at a time: a new one replaces the old.

**Library.** Sonner fits: `position="bottom-center"`, `duration={4000}`, unstyled with these tokens.

**Maps to.** src/components/pass/BackupLinkBox.tsx (#3), src/components/pay/PayScreen.tsx (#2).

### PriceBlock

The price block shows the tenge price large and the ZEC equivalent in mono beneath it.

**Two orders of the same pair.** Organizers think in tenge, wallets in ZEC. Before the purchase the tenge price leads (Geologica 700 30/36) with “≈ 0.01584862 ZEC” in mono 13/18 `text-muted`. On /pay the order flips: the exact ZEC amount leads in `t-amount-xl` (JetBrains Mono 600 30/36) with “≈ 5 000 ₸” below.

**Rate note.** One line, `t-caption` `text-muted`: “1 ZEC ≈ 315 485 ₸ · тестнет, цена условная”. It is required wherever a tenge price is shown: the tenge figure is indicative, not a settlement.

**Formatting.** Tenge: thin-space thousands, sign after the number. ZEC: 8 decimals, point separator, unit “ZEC” in smaller mono after a space. Use “≈” for every converted figure.

**Buy bar.** Sticks to the bottom on phones: `surface-raised`, top radius `radius-lg`, `shadow-2`, padding 12×16×16 plus the safe-area inset; price left, lg primary button right (flex 1, min 180 px). When the label is long (KZ) the button wraps under the price at full width.

**Maps to.** src/components/slots/BuyButton.tsx (#5), src/components/pay/PayScreen.tsx (#2).

### QrPayment

The QR payment block holds the exact amount, the ZIP-321 QR code, the quote timer and the two wallet actions.

**Anatomy, top to bottom.** (1) “Отправьте ровно” label + amount in `t-amount-xl` + “≈ 5 000 ₸”. (2) QR plate: always white `#FFFFFF` with 12 px padding and `radius-sm`, modules ink `#0E2233`, in both themes. QR side 232 px on phones, 280 px on desktop; error correction M; the ZPass mark (34 px on a white 12-radius pad) in the centre. (3) Helper line naming tested wallets. (4) Quote timer: “Цена зафиксирована ещё 18:42” with a 6 px bar that empties over 20 minutes. (5) Primary lg “Открыть в кошельке” (the `zcash:` URI as an `<a href>`), secondary “Скопировать запрос на оплату”. Card padding `space-5`, gap `space-4`.

**States.** Awaiting: as above. Seen: QR shrinks to 160 px at 10% opacity with a white chip “Платёж получен”; buttons and timer disappear. Paid: the block is replaced by the pass card. Quote expired: timer becomes a neutral badge “Фиксация цены закончилась”; QR and buttons stay active, because a late payment still counts.

**Accessibility.** The QR is `role="img"` with `aria-label` “QR-код платёжного запроса на 0.01584862 ZEC”. Everything the QR carries is reachable by the two buttons. The timer is text, updated once a second, with `aria-live="off"` (announce only at 5 and 1 minute).

**Do not** theme the QR plate dark, round the modules, or overlay more than the centre mark.

**Maps to.** src/components/pay/PayScreen.tsx (#2).

### PassCard

The pass card is a navy ticket with the fingerprint ornament, the offer title, a tear line and the pass number.

**The hero object.** Wherever a pass appears (landing, /pay paid, /p, storyboard) it is this card. It is navy (`pass`) in both themes so a pass always looks like the same thing.

**Anatomy.** Radius `radius-lg`, `shadow-2`. Top: padding `space-5`, ornament 84 px, then type line (12/16 semibold, `accent`, 16 px icon), title (`t-title-md`, `pass-ink`, balanced wrap, up to 3 lines), optional sub line (13/18, `pass-muted`). Tear: 2 px dashed line inset `space-5`, with two 22 px half-round notches cut in the page colour (`bg`; use `.on-surface` when the card sits on a `surface`). Stub: padding 16×20×20, “Пропуск №” (12/16 `pass-muted`) over the fingerprint in mono 17/24, status badge on the right (wraps below on narrow widths).

**States.** paid (success badge), seen (info, “Подтверждается”), awaiting (neutral), underpaid (warning), used (neutral, “Вход выполнен”: events after check-in). Ghost: dashed outline, no fill, muted text, masked fingerprint: the pass exists but its key is not in this browser.

**Width.** Fills the column up to `container-narrow` (480). Minimum 300.

**Motion.** On paid, the card enters with a 12 px rise and fade over `dur-slow` `ease-out`. No flips, no confetti.

**Maps to.** src/components/pass/PassView.tsx (#3); reused by /pay paid (#2) and landing (#5).

### PassRow

A pass row lists one pass in “My passes”: ornament, title, type and fingerprint, status.

**Anatomy.** Whole row is one link (min-height 72, padding 12×16). Ornament 48 px; title `t-title-sm` (wraps); meta line: type · fingerprint in mono 13/18; status badge on its own line; 20 px chevron right. Rows separated by a 1 px `border` line inside one flush card.

**Order.** Newest first. Unpaid orders older than 24 h are hidden.

**Empty state.** See EmptyState: ghost ornament, “В этом браузере пока нет пропусков”, two actions.

**Maps to.** src/components/pass/MyPasses.tsx (#3).

### BackupLinkBox

The backup link box is the one gold-tinted box on a screen: it asks the buyer to save the link that restores the pass.

**Why it is loud.** Losing the key loses the pass and there is no account to recover it. This box is the only place where `accent-soft` fill and a 2 px `accent-text` outline are used together.

**Anatomy.** Padding `space-5`, radius `radius-md`, gap `space-3`. Head: 28 px key icon (`accent-text`), title `t-title-md`, one sentence 13/18. Link row: mono 13/20 on `surface`, the secret part after `#k=` masked with dots, a 44 px eye button reveals it. Actions: ink “Скопировать ссылку” (flex 1) + secondary “Поделиться” (Web Share API; hidden where unsupported). Footnote `t-caption`: the paper-ticket warning.

**States.** Default (gold). Copied: toast “Ссылка скопирована” and the copy button label switches to “Скопировано” for 2 s. Saved: after copy or share the box calms down to a plain card with a green check and “Ссылка-бэкап сохранена”; the actions stay.

**Placement.** On /pay right under the pass card in the paid state, above “Открыть пропуск”. On /p under the door instructions.

**Security copy.** Say plainly that anyone with the link can use the pass. Never put the full link in page titles, analytics or logs; never render it in a QR by default.

**Maps to.** src/components/pass/BackupLinkBox.tsx (#3), shown by #2 on paid.

### ChallengeResult

The challenge result is what the guest sees on their own phone after scanning: full-bleed green or red, or a calm card for recoverable cases.

**Two families.** Final answers mirror the checker screen so both people see the same thing: accepted = `signal-admit` full-bleed with a white circle and check; refused = `signal-deny` with a white rounded square and cross, plus hatch bands top and bottom. Recoverable cases are calm cards on `bg`: the person is not being turned away, they need one more step.

| Reason | Treatment | Next step shown |
|---|---|---|
| ok | green full-bleed | none |
| already_used | red full-bleed | link to “Мои пропуска” |
| wrong_event | red full-bleed | link to “Мои пропуска” |
| bad_signature | red full-bleed | “Откройте ссылку-бэкап” |
| not_paid | warning card, hourglass | button “Проверить оплату” |
| expired / closed | info card, refresh icon | “Отсканируйте новый код” |
| no pass in this browser | info card, ghost ornament, 2 numbered steps | primary “Вставить ссылку-бэкап” |
| rate_limited / network | warning card | “Попробовать снова” |

**Shape, not only colour.** Circle + check versus square + cross, and the hatch bands, make the two results distinguishable in greyscale and for red-green colour blindness.

**Anatomy (full-bleed).** Below the 56 px header: padding 32×20, gap `space-5`; icon plate 96 px (56 px glyph, stroke 3); headline `t-display-lg`; reason `t-title-md`; hint `t-body-lg`; then ornament 48–56 px + “№ fingerprint” in mono 17/24. All text `signal-ink` (6.5:1 on green, 7.3:1 on red).

**Signing state.** Card with a 44 px spinner, “Подписываем вызов…”, “Ключ не покидает этот браузер.” Usually under a second: show it for at least 400 ms so the screen does not flash.

**Feedback.** `navigator.vibrate(60)` on accept, `[60, 60, 60]` on refuse, where available. Result container is `role="alert"`.

**Maps to.** src/components/challenge/ChallengeResponder.tsx, src/app/c/[challengeId]/page.tsx (#4).

### CheckerSignal

The checker signal fills the whole door screen with one word, green or red, readable from three metres.

**One job.** A volunteer at a door, a queue, bad light. The answer must be readable without reading: colour, shape, one word.

**Anatomy (tablet landscape 1024×768).** Full-screen field, padding `space-16`, content vertically centred, gap `space-6`. Row 1: icon plate 144 px, white, with an 88 px glyph (stroke 3) in the field colour: circle + check for admitted, `radius-xl` square + cross for denied. Headline in `t-signal` (Geologica 800, 88/88): “Вход разрешён” / “Вход запрещён”. Denied adds the reason in `t-display-md` under the headline. Row 2: ornament 72 px, “Пропуск №” + fingerprint in mono 24/30, and the door counter (“Вошло 24 из 60”) at the right. Row 3: a 6 px white bar that empties in 3 s and the line “Следующий код через 2 с · нажмите, чтобы продолжить”.

**Colour.** `signal-admit` #126B41 and `signal-deny` #A81E14, identical in light and dark themes; text `signal-ink` white (6.5:1 and 7.3:1). Denied carries 28 px diagonal hatch bands at the top and bottom edges.

**Behaviour.** Appears within `dur-signal` (160 ms) of the poll result, no slide. Stays 3 s, then returns to the QR with a fresh challenge; a tap or the space bar skips the wait. Optional sound: a short high tone for admit, a low double tone for deny, off by default with a toggle in the header. `z-signal`, `role="alert"`, focus moves to the headline.

**Phone layout.** Same order stacked, headline `t-display-lg`, icon plate 96 px.

**Privacy.** The screen never shows more than the fingerprint. No names exist to show.

**Maps to.** src/app/check/** (#6).

### CountdownRing

The countdown ring shows how long the current door code lives; the code rotates every 45 seconds.

**Anatomy.** SVG ring, 6 px stroke, round cap: track `surface-sunken`, value `text`; seconds left in the centre, mono 20/20 semibold. 88 px on tablets, 64 px on phones.

**Behaviour.** The arc empties clockwise over 45 s with a linear transition per second. In the last 10 s the arc turns `warning`. At 0 the QR cross-fades to the new code over `dur-base` and the ring refills. With reduced motion the arc steps once a second and the QR swaps without a fade.

**Why 45 s when a challenge lives 60 s.** The 15 s overlap means a guest who scanned at the last moment still gets through.

**The QR beside it.** White plate, 24 px padding, `radius-xl`, `shadow-2`, QR 420 px on a 1024 px screen (about 55% of the screen height), error correction Q, URL `https://zpass.systm.kz/c/<id>`. Keep the screen at full brightness: request a wake lock.

**Accessibility.** `role="timer"`; the text “Новый код через 32 с” beside the ring carries the same value.

**Maps to.** src/app/check/** (#6).

### FundTotals

Fund totals show raised, spent and remaining in ZEC with tenge beneath, over one bar split into spent and remaining.

**Anatomy.** Three stats in a row (grid of 3): label 12/16 semibold `text-muted` with a 10 px swatch, value in mono 17/24 semibold (26/32 on desktop), unit line “ZEC · ≈ 581 155 ₸” 12/16. Under them one 12 px pill bar equal to Raised: the spent part is a diagonal ink hatch, the remaining part is `accent`. Footnote `t-caption`: number of donations and “итоги считаются по зарегистрированному кошельку организатора”.

**Legend by pattern.** Raised = solid ink swatch, Spent = hatch, Remaining = gold with a darker edge. The three are distinguishable without colour.

**Numbers.** ZEC to 4 decimals in the totals (full 8 in rows). Raised must equal the sum of the feed; Remaining = Raised − Spent. Tenge figures use the current rate and always carry “≈”.

**With a goal (optional).** The schema has no goal field. If `goal_kzt` is added later: put “из 1 000 000 ₸” after Raised and scale the bar to the goal, with the unfilled part in `surface-sunken`.

**Accessibility.** The bar is `role="img"` with `aria-label` “Потрачено 33% собранного”.

**Maps to.** src/components/slots/FundraiserSlot.tsx (#8), src/components/slots/SpendingSlot.tsx (#9).

### DonationRow

A donation row shows one incoming payment: ornament, fingerprint, day and amount; your own row is highlighted in gold.

**Anatomy.** Min-height 60, padding 8×16. Ornament 36 px; fingerprint in mono 13/18; day under it (`t-caption`: “сегодня”, “19 дек”: the day, never the time or block, so a donor is harder to match to a transaction). Right: ZEC amount in `t-amount` and “≈ 3 000 ₸” 12/16 muted.

**“This is you”.** When the row's fingerprint matches a key in this browser: fill `accent-soft`, a 4 px `accent` bar on the inside left edge, and the day line is replaced by “Это ваш платёж” with a 16 px check in `accent-text` (6:1). The bar, the label and the icon carry the meaning, not the tint alone. Add a neutral callout under the list: “Какая строка ваша, видно только в этом браузере: ключ хранится здесь.”

**Motion.** A new row slides in from the top over `dur-base`; your own row pulses its tint once (`dur-slow`) the first time it appears.

**Empty.** “Поступлений пока нет. Станьте первым.” in the EmptyState pattern, compact.

**Maps to.** src/components/slots/FundraiserSlot.tsx (#8).

### SpendRow

A spend row shows one outgoing payment of the organizer: description, block, transaction and amount.

**Anatomy.** Padding 12×16, min-height 60. Left: description in `t-body-strong` (wraps), then “блок 3 412 880 · 9c41…e07a” in 12/16 with the txid as a mono link. Right: “−0.50200000” in `t-amount` and “≈ 158 373 ₸”.

**Unlabelled.** Spends without a description are still public: the label reads “без описания” in italic `text-muted`. Do not hide them: that is the point of the report.

**Never shown.** Recipient addresses.

**Organizer side.** The same data is a table row with a fundraiser select, a description input and “Сохранить”; unlabelled rows have a `warning-soft` background and a primary small button. See the Org-Spends artboard.

**Maps to.** src/components/slots/SpendingSlot.tsx, src/app/dashboard/spends/** (#9).

### Header

The header carries the logo, the TESTNET badge, “My passes”, the organizer link and the language switcher.

**Phone (< `bp-sm`).** Height 56, padding 0×16, fill `surface`, 1 px bottom line `border`. Left: logo + TESTNET badge. Right: “My passes” as a 44 px ticket icon button (with `aria-label`), then the compact language button. The organizer link moves to the footer. This fits 390 px in all three languages because no nav label is rendered.

**Desktop.** Height 64, padding 0×32. Nav links 13/16 semibold with 44 px hit areas; the signed-in organizer shows as an `info` badge with their profile name; language switcher segmented.

**Sticky.** Sticky at the top with `z-header`. No blur, no transparency: a solid surface reads better on video.

**Minimal variant.** /c and /check drop the nav: logo, TESTNET, language (and the door counter on /check).

**Footer.** Padding 24×16, 13/18 `text-muted`, top line `border`: “Только тестнет · без аккаунтов и почты”, links: Организаторам, Кто что видит, GitHub.

**Maps to.** src/components/shell/Header.tsx, Footer.tsx (#5).

### OfferHeader

The offer header introduces an event, course or fundraiser: cover band, type, title, organizer with the verified badge, and facts.

**Order.** Cover band (112 px, full bleed) → type badge (+ “Мест нет” in `danger` when sold out) → title (`t-title-lg` on phones, `t-display-lg` on desktop, balanced wrap) → organizer line (13/18: “организатор: **Name**” + verified badge, wraps) → facts (15/22 rows with 20 px icons: date, place, seats left; for courses: what is inside, reuse; fundraisers skip facts and go straight to totals).

**Spacing.** Page padding 20×16; `space-3` inside the title group, `space-6` between groups.

**Dates.** Weekday, day, month, time in the page language; Astana time (UTC+5) without naming the zone on buyer pages.

**Sold out.** Badge next to the type, neutral callout explaining that started orders can still complete, buy button disabled with the label “Мест нет”.

**Maps to.** src/app/o/[slug]/page.tsx (#5), slots: EventSlot (#6), CourseSlot (#7), FundraiserSlot (#8).

### Card

Cards group related content on a white surface with a hairline; raised cards float above the page.

**Card.** Fill `surface`, radius `radius-md`, 1 px inset `border`, padding `space-5` (`space-4` in dense lists). No shadow at rest.

**Raised.** `shadow-2` instead of the hairline: the desktop purchase card, the login card, sheets.

**Flush.** No padding, `overflow: hidden`; rows inside are separated by 1 px `border` lines. Used for lists (passes, feed, spends) and for cards with a cover band.

**Do not** nest cards, tint cards by status (use a callout), or give cards a coloured side stripe.

**Maps to.** replaces .card in src/app/globals.css.

### Table

Tables are for the organizer on a laptop: orders, offers and spends.

**Anatomy.** Wrapper with `radius-md`, 1 px `border`, horizontal scroll on overflow. Header row: `surface-sunken`, 12/16 semibold `text-muted`, padding 10×16. Cells: 13/18, padding 12×16, 1 px top line. Numbers right-aligned in mono, never wrapped.

**Attention rows.** Underpaid orders and unlabelled spends get a `warning-soft` row background plus a warning badge in the row: tint and badge together.

**Phone.** Below `bp-md` tables become stacked cards (see Org-Dashboard-Mobile); do not shrink the type.

**Semantics.** Real `<table>`, `<th scope="col">`, a visually hidden `<caption>`.

**Maps to.** src/app/dashboard/page.tsx (#5), dashboard/spends (#9).

### EmptyState

Empty states and error pages explain what is missing and offer one or two ways forward.

**Empty state.** Dashed 2 px `border` outline, radius `radius-md`, padding 40×20, centred. Ghost ornament 72 px, title `t-title-md`, one sentence, one primary and at most one secondary action.

**Error page.** A result card (see ChallengeResult's calm card): 88 px plate with a ghost ornament (404) or an alert icon on `warning-soft` (500), the code in mono `t-label`, title `t-title-lg`, one sentence, primary lg block button, secondary “Мои пропуска”.

**Tone.** Say what happened and what is safe: “Ваш пропуск и платёж в безопасности. Попробуйте через минуту.” Never blame the person, never show a stack trace or an error id as the headline.

**Loading.** Skeleton blocks in `surface-sunken` with a 1.4 s opacity pulse; static under reduced motion. Skeletons mirror the final layout so nothing jumps.

**Maps to.** src/app/o/[slug]/not-found.tsx (#5), src/components/pass/MyPasses.tsx (#3), error.tsx.

### WhoSeesWhat

The privacy explainer is a table of six parties with what each one sees and does not see.

**Why a table.** Privacy claims are easier to trust when they can be checked row by row, with the uncomfortable rows included (the service holds the organizer's viewing key).

**Anatomy.** Rows: who (15/20 semibold with a 20 px icon, 132 px column), sees (16 px eye in `info` + text), does not see (16 px eye-off in `text-muted` + text). 13/18 text, 12 px row padding, 1 px lines. Below `bp-md` each row stacks: who, then sees, then does not see.

**Rows, in this order.** Покупатель, Организатор, Сервис ZPass, Контролёр, Публика, Блокчейн. Copy is in the copy deck; keep it literal.

**Placement.** Landing (full), linked from every offer page's privacy callout, and as the closing frame of the demo video. The wallet onboarding page shows the “service” row expanded.

**Semantics.** A real table with column headers “Кто”, “Видит”, “Не видит” (visually hidden on phones); icons are decorative.

**Maps to.** src/app/page.tsx (#5), README “Zcash Integration” (#12).

## Screens

Heights are content heights at the given width; phone screens are 390 wide. Links open the artboard on the canvas.

### Покупатель

| Artboard | Size | Route | Ticket |
|---|---|---|---|
| [Лендинг · телефон · RU](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Main) | 390×2620 | `/` | #5 shell |
| [Лендинг · телефон · KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Mobile-KZ) | 390×2644 | `/` | #5 shell |
| [Лендинг · десктоп · RU](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Desktop) | 1280×1696 | `/` | #5 shell |
| [Landing · desktop · EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Desktop-EN) | 1280×1658 | `/` | #5 shell |
| [Событие · RU](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event) | 390×844 | `/o/[slug]` | #5 shell + #6 events |
| [Событие · KZ (длинные строки)](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-KZ) | 390×866 | `/o/[slug]` | #6 events |
| [Event · EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-EN) | 390×844 | `/o/[slug]` | #6 events |
| [Событие · мест нет](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-SoldOut) | 390×844 | `/o/[slug]` | #6 events |
| [Курс · RU](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Course) | 390×844 | `/o/[slug]` | #7 courses |
| [Событие · десктоп](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-Desktop) | 1280×900 | `/o/[slug]` | #5 shell + #6 events |
| [Оплата · ждём платёж](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting) | 390×1064 | `/pay/[orderId]` | #2 buy flow |
| [Оплата · платёж виден](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Seen) | 390×875 | `/pay/[orderId]` | #2 buy flow |
| [Оплата · оплачено + ссылка-бэкап](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Paid) | 390×995 | `/pay/[orderId]` | #2 buy flow + #3 pass |
| [Оплата · недоплата](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Underpaid) | 390×866 | `/pay/[orderId]` | #2 buy flow |
| [Оплата · котировка истекла](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Expired) | 390×1147 | `/pay/[orderId]` | #2 buy flow |
| [Оплата · оплачено · KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Paid-KZ) | 390×1011 | `/pay/[orderId]` | #2 buy flow |
| [Pay · awaiting · EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting-EN) | 390×1064 | `/pay/[orderId]` | #2 buy flow |
| [Оплата · десктоп](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting-Desktop) | 1280×803 | `/pay/[orderId]` | #2 buy flow |
| [Мой пропуск](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pass) | 390×1115 | `/p/[orderId]` | #3 pass wallet |
| [Пропуска нет в этом браузере](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pass-Missing) | 390×894 | `/p/[orderId]` | #3 pass wallet |
| [Мои пропуска](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-My-Passes) | 390×844 | `/my` | #3 pass wallet |
| [Мои пропуска · пусто](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-My-Passes-Empty) | 390×844 | `/my` | #3 pass wallet |

### Вход и курс

| Artboard | Size | Route | Ticket |
|---|---|---|---|
| [Подписываем](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Signing) | 390×844 | `/c/[challengeId]` | #4 challenges |
| [Принято](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Success) | 390×844 | `/c/[challengeId]` | #4 challenges |
| [Отказ · уже прошли](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Already-Used) | 390×844 | `/c/[challengeId]` | #4 challenges |
| [Отказ · другое событие](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Wrong-Event) | 390×844 | `/c/[challengeId]` | #4 challenges |
| [Отказ · не тот ключ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Bad-Signature) | 390×844 | `/c/[challengeId]` | #4 challenges |
| [Отказ · не оплачен](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Not-Paid) | 390×844 | `/c/[challengeId]` | #4 challenges |
| [Код устарел](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Expired) | 390×844 | `/c/[challengeId]` | #4 challenges |
| [Пропуск не найден в этом браузере](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-No-Pass) | 390×844 | `/c/[challengeId]` | #4 challenges |
| [Отказ · KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Already-Used-KZ) | 390×844 | `/c/[challengeId]` | #4 challenges |
| [Контролёр · QR и отсчёт](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Idle) | 1024×768 | `/check/[offerId]` | #6 events |
| [Контролёр · вход разрешён](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Admitted) | 1024×768 | `/check/[offerId]` | #6 events |
| [Контролёр · вход запрещён](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Denied) | 1024×768 | `/check/[offerId]` | #6 events |
| [Контролёр · запрещён · KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Denied-KZ) | 1024×768 | `/check/[offerId]` | #6 events |
| [Checker · admitted · EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Admitted-EN) | 1024×768 | `/check/[offerId]` | #6 events |
| [Контролёр · телефон](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Phone) | 390×844 | `/check/[offerId]` | #6 events |
| [Курс · закрыт](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Course-Locked) | 390×844 | `/course/[slug]` | #7 courses |
| [Курс · страница](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Course-Page) | 390×844 | `/course/[slug]` | #7 courses |
| [Курс · файл](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Course-File) | 390×844 | `/course/[slug]` | #7 courses |
| [Курс · скрытая ссылка](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Course-Link) | 390×844 | `/course/[slug]` | #7 courses |

### Сбор

| Artboard | Size | Route | Ticket |
|---|---|---|---|
| [Сбор · ваш платёж подсвечен](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund) | 390×1749 | `/o/[slug]` | #8 fundraisers + #9 spending |
| [Сбор · другой браузер](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-Other-Browser) | 390×1617 | `/o/[slug]` | #8 fundraisers |
| [Fundraiser · EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-EN) | 390×1693 | `/o/[slug]` | #8 fundraisers |
| [Сбор · KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-KZ) | 390×1770 | `/o/[slug]` | #8 fundraisers |
| [Сбор · десктоп](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-Desktop) | 1280×900 | `/o/[slug]` | #8 fundraisers + #9 spending |

### Организатор

| Artboard | Size | Route | Ticket |
|---|---|---|---|
| [Вход организатора](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Login) | 1280×800 | `/login` | #10 onboarding |
| [Кошелёк · UFVK](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Wallet) | 1280×857 | `/dashboard/wallet` | #10 onboarding |
| [Кошелёк · синхронизация и привязка](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Wallet-States) | 1280×700 | `/dashboard/wallet` | #10 onboarding |
| [Кабинет · десктоп](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Dashboard) | 1280×1094 | `/dashboard` | #5 shell |
| [Dashboard · EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Dashboard-EN) | 1280×1022 | `/dashboard` | #5 shell |
| [Кабинет · телефон](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Dashboard-Mobile) | 390×910 | `/dashboard` | #5 shell |
| [Новое событие](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-New-Event) | 1280×1042 | `/dashboard/new/event` | #6 events |
| [Новый курс](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-New-Course) | 1280×1146 | `/dashboard/new/course` | #7 courses |
| [Новый сбор](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-New-Fundraiser) | 1280×800 | `/dashboard/new/fundraiser` | #8 fundraisers |
| [Отчёт о тратах](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Spends) | 1280×839 | `/dashboard/spends` | #9 spending |

### Состояния и темы

| Artboard | Size | Route | Ticket |
|---|---|---|---|
| [Предложение не найдено](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Sys-Offer-404) | 390×844 | `/o/[slug]/not-found` | #5 shell |
| [Заказ не найден](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Sys-Order-404) | 390×844 | `/pay/[orderId]` | #2 buy flow |
| [Ошибка сервера](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Sys-Error) | 390×844 | `error.tsx` | #5 shell |
| [Тосты и выбор языка](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Sys-Toasts) | 390×640 |  | #5 shell |
| [Оплата · тёмная](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Pay-Awaiting) | 390×1064 |  | #2 buy flow |
| [Оплачено · тёмная](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Pay-Paid) | 390×995 |  | #2 buy flow |
| [Сбор · тёмная](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Fund) | 390×1749 |  | #8 fundraisers |
| [Контролёр · тёмная](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Check-Idle) | 1024×768 |  | #6 events |
| [Кабинет · тёмная](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Dashboard) | 1280×1094 |  | #5 shell |

### Сторибоард

| Artboard | Size | Route | Ticket |
|---|---|---|---|
| [1 · 0:00–0:20 · The problem and the promise](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-1-Problem) | 1600×900 |  | #12 submission |
| [2 · 0:20–0:45 · Organizer: sign in, verify, create](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-2-Organizer) | 1600×900 |  | #12 submission |
| [3 · 0:45–1:10 · Buyer: QR, pay in Zingo, paid](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-3-Buy) | 1600×900 |  | #12 submission |
| [4 · 1:10–1:30 · Door: scan, green; scan again, red](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-4-Door) | 1600×900 |  | #12 submission |
| [5 · 1:30–2:05 · Course unlock and a verifiable donation](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-5-Course-Fund) | 1600×900 |  | #12 submission |
| [6 · 2:05–2:30 · Spending report](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-6-Spends) | 1600×900 |  | #12 submission |
| [7 · 2:30–3:00 · Who sees what, limits, link](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-7-Privacy) | 1600×900 |  | #12 submission |

## Implementation handoff

Design only: nothing below has been applied to `src/`. Each step names the ticket that owns the files (see `CONTRIBUTING.md`).

### 1. Fonts (`src/app/layout.tsx`, ticket #5)

```tsx
import { Geologica, Golos_Text, JetBrains_Mono } from "next/font/google";
const geologica = Geologica({ subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["600", "700", "800"], variable: "--font-geologica" });
const golos = Golos_Text({ subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["400", "500", "600", "700"], variable: "--font-golos" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-jetbrains" });
// <html className={`${geologica.variable} ${golos.variable} ${jetbrains.variable}`}>
```

`cyrillic-ext` is what carries the Kazakh letters. Replace the Geist imports.

### 2. Tokens (`src/app/globals.css`, core)

Replace the current `:root` / `@theme` blocks with this. The legacy aliases keep `bg-background`, `text-foreground`, `text-muted`, `text-accent-strong` working, so tickets can migrate one at a time.

```css
@import "tailwindcss";

/* 1. Role values per theme. Light first; dark by system setting or data-theme. */
:root {
  --bg: #F6F4EF;
  --surface: #FFFFFF;
  --surface-raised: #FFFFFF;
  --surface-sunken: #ECE8DF;
  --border: #DAD5C8;
  --border-strong: #7D786B;
  --text: #0E2233;
  --text-muted: #4A5868;
  --accent: #F4B728;
  --accent-hover: #E3A50F;
  --accent-edge: #A87400;
  --accent-ink: #1B1400;
  --accent-text: #7A5200;
  --accent-soft: #FBEFCC;
  --info: #0B5C9E;
  --info-soft: #DCEBF8;
  --success: #146C43;
  --success-soft: #DCF1E4;
  --warning: #9A4A00;
  --warning-soft: #FBE7D3;
  --danger: #B42318;
  --danger-soft: #FBE3E0;
  --neutral-soft: #E6E2D8;
  --pass: #0E2233;
  --pass-ink: #F6F4EF;
  --pass-muted: #A9B8C6;
  --orn-sky: #7CC0F2;
  --orn-ground: #0A1A28;
  --qr-plate: #FFFFFF;
  --qr-ink: #0E2233;
  --signal-admit: #126B41;
  --signal-deny: #A81E14;
  --signal-ink: #FFFFFF;
  --status-awaiting: var(--text-muted);
  --status-seen: var(--info);
  --status-paid: var(--success);
  --status-underpaid: var(--warning);
  --status-expired: var(--text-muted);
  --shadow-1: 0 1px 2px rgba(14,34,51,0.07), 0 1px 1px rgba(14,34,51,0.04);
  --shadow-2: 0 6px 16px rgba(14,34,51,0.10), 0 2px 4px rgba(14,34,51,0.06);
  --shadow-3: 0 18px 40px rgba(14,34,51,0.18), 0 4px 10px rgba(14,34,51,0.08);
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #0A1622;
    --surface: #111F2D;
    --surface-raised: #182A3A;
    --surface-sunken: #0C1924;
    --border: #25384A;
    --border-strong: #667E96;
    --text: #EDF1F5;
    --text-muted: #A2B3C4;
    --accent: #F4B728;
    --accent-hover: #FFCB52;
    --accent-edge: #F4B728;
    --accent-ink: #1B1400;
    --accent-text: #F4B728;
    --accent-soft: #2B2410;
    --info: #7CC0F2;
    --info-soft: #0F2A42;
    --success: #4FCB8D;
    --success-soft: #0F2E20;
    --warning: #FFA35C;
    --warning-soft: #33200F;
    --danger: #FF8A80;
    --danger-soft: #391512;
    --neutral-soft: #1B2C3B;
    --pass: #182A3A;
    --pass-ink: #EDF1F5;
    --pass-muted: #A2B3C4;
    --orn-sky: #7CC0F2;
    --orn-ground: #0A1A28;
    --qr-plate: #FFFFFF;
    --qr-ink: #0E2233;
    --signal-admit: #126B41;
    --signal-deny: #A81E14;
    --signal-ink: #FFFFFF;
    --status-awaiting: var(--text-muted);
    --status-seen: var(--info);
    --status-paid: var(--success);
    --status-underpaid: var(--warning);
    --status-expired: var(--text-muted);
    --shadow-1: 0 1px 2px rgba(0,0,0,0.5);
    --shadow-2: 0 6px 16px rgba(0,0,0,0.5), 0 2px 4px rgba(0,0,0,0.4);
    --shadow-3: 0 18px 40px rgba(0,0,0,0.6), 0 4px 10px rgba(0,0,0,0.5);
    color-scheme: dark;
  }
}
:root[data-theme="dark"] {
  --bg: #0A1622;
  --surface: #111F2D;
  --surface-raised: #182A3A;
  --surface-sunken: #0C1924;
  --border: #25384A;
  --border-strong: #667E96;
  --text: #EDF1F5;
  --text-muted: #A2B3C4;
  --accent: #F4B728;
  --accent-hover: #FFCB52;
  --accent-edge: #F4B728;
  --accent-ink: #1B1400;
  --accent-text: #F4B728;
  --accent-soft: #2B2410;
  --info: #7CC0F2;
  --info-soft: #0F2A42;
  --success: #4FCB8D;
  --success-soft: #0F2E20;
  --warning: #FFA35C;
  --warning-soft: #33200F;
  --danger: #FF8A80;
  --danger-soft: #391512;
  --neutral-soft: #1B2C3B;
  --pass: #182A3A;
  --pass-ink: #EDF1F5;
  --pass-muted: #A2B3C4;
  --orn-sky: #7CC0F2;
  --orn-ground: #0A1A28;
  --qr-plate: #FFFFFF;
  --qr-ink: #0E2233;
  --signal-admit: #126B41;
  --signal-deny: #A81E14;
  --signal-ink: #FFFFFF;
  --status-awaiting: var(--text-muted);
  --status-seen: var(--info);
  --status-paid: var(--success);
  --status-underpaid: var(--warning);
  --status-expired: var(--text-muted);
  --shadow-1: 0 1px 2px rgba(0,0,0,0.5);
  --shadow-2: 0 6px 16px rgba(0,0,0,0.5), 0 2px 4px rgba(0,0,0,0.4);
  --shadow-3: 0 18px 40px rgba(0,0,0,0.6), 0 4px 10px rgba(0,0,0,0.5);
  color-scheme: dark;
}

/* 2. Tailwind v4 theme: utilities like bg-surface, text-text-muted, rounded-md, shadow-2. */
@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-surface-raised: var(--surface-raised);
  --color-surface-sunken: var(--surface-sunken);
  --color-border: var(--border);
  --color-border-strong: var(--border-strong);
  --color-text: var(--text);
  --color-text-muted: var(--text-muted);
  --color-accent: var(--accent);
  --color-accent-hover: var(--accent-hover);
  --color-accent-edge: var(--accent-edge);
  --color-accent-ink: var(--accent-ink);
  --color-accent-text: var(--accent-text);
  --color-accent-soft: var(--accent-soft);
  --color-info: var(--info);
  --color-info-soft: var(--info-soft);
  --color-success: var(--success);
  --color-success-soft: var(--success-soft);
  --color-warning: var(--warning);
  --color-warning-soft: var(--warning-soft);
  --color-danger: var(--danger);
  --color-danger-soft: var(--danger-soft);
  --color-neutral-soft: var(--neutral-soft);
  --color-pass: var(--pass);
  --color-pass-ink: var(--pass-ink);
  --color-pass-muted: var(--pass-muted);
  --color-orn-sky: var(--orn-sky);
  --color-orn-ground: var(--orn-ground);
  --color-qr-plate: var(--qr-plate);
  --color-qr-ink: var(--qr-ink);
  --color-signal-admit: var(--signal-admit);
  --color-signal-deny: var(--signal-deny);
  --color-signal-ink: var(--signal-ink);
  --color-status-awaiting: var(--status-awaiting);
  --color-status-seen: var(--status-seen);
  --color-status-paid: var(--status-paid);
  --color-status-underpaid: var(--status-underpaid);
  --color-status-expired: var(--status-expired);
  /* legacy aliases so the current classes keep working during migration */
  --color-background: var(--bg);
  --color-foreground: var(--text);
  --color-muted: var(--text-muted);
  --color-accent-strong: var(--accent-text);

  --font-display: var(--font-geologica), "Golos Text", system-ui, sans-serif;
  --font-sans: var(--font-golos), system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: var(--font-jetbrains), ui-monospace, "SF Mono", Menlo, monospace;

  --text-display-xl: 3.5rem;
  --text-display-xl--line-height: 3.75rem;
  --text-display-xl--font-weight: 700;
  --text-display-xl--letter-spacing: -0.02em;
  --text-display-lg: 2.5rem;
  --text-display-lg--line-height: 2.75rem;
  --text-display-lg--font-weight: 700;
  --text-display-lg--letter-spacing: -0.02em;
  --text-display-md: 1.875rem;
  --text-display-md--line-height: 2.25rem;
  --text-display-md--font-weight: 700;
  --text-display-md--letter-spacing: -0.015em;
  --text-title-lg: 1.5rem;
  --text-title-lg--line-height: 1.875rem;
  --text-title-lg--font-weight: 600;
  --text-title-lg--letter-spacing: -0.01em;
  --text-title-md: 1.25rem;
  --text-title-md--line-height: 1.625rem;
  --text-title-md--font-weight: 600;
  --text-title-md--letter-spacing: -0.005em;
  --text-title-sm: 1.0625rem;
  --text-title-sm--line-height: 1.5rem;
  --text-title-sm--font-weight: 600;
  --text-title-sm--letter-spacing: 0;
  --text-body-lg: 1.0625rem;
  --text-body-lg--line-height: 1.625rem;
  --text-body-lg--font-weight: 400;
  --text-body-lg--letter-spacing: 0;
  --text-body: 0.9375rem;
  --text-body--line-height: 1.375rem;
  --text-body--font-weight: 400;
  --text-body--letter-spacing: 0;
  --text-body-strong: 0.9375rem;
  --text-body-strong--line-height: 1.375rem;
  --text-body-strong--font-weight: 600;
  --text-body-strong--letter-spacing: 0;
  --text-body-sm: 0.8125rem;
  --text-body-sm--line-height: 1.125rem;
  --text-body-sm--font-weight: 400;
  --text-body-sm--letter-spacing: 0;
  --text-label: 0.8125rem;
  --text-label--line-height: 1rem;
  --text-label--font-weight: 600;
  --text-label--letter-spacing: 0.01em;
  --text-caption: 0.75rem;
  --text-caption--line-height: 1rem;
  --text-caption--font-weight: 500;
  --text-caption--letter-spacing: 0.01em;
  --text-amount-xl: 1.875rem;
  --text-amount-xl--line-height: 2.25rem;
  --text-amount-xl--font-weight: 600;
  --text-amount-xl--letter-spacing: -0.02em;
  --text-amount: 0.9375rem;
  --text-amount--line-height: 1.375rem;
  --text-amount--font-weight: 500;
  --text-amount--letter-spacing: 0;
  --text-code: 0.8125rem;
  --text-code--line-height: 1.25rem;
  --text-code--font-weight: 400;
  --text-code--letter-spacing: 0;
  --text-signal: 5.5rem;
  --text-signal--line-height: 5.5rem;
  --text-signal--font-weight: 800;
  --text-signal--letter-spacing: -0.03em;

  --radius-xs: 6px;
  --radius-sm: 10px;
  --radius-md: 14px;
  --radius-lg: 20px;
  --radius-xl: 28px;
  --radius-pill: 999px;
  --shadow-1: var(--shadow-1);
  --shadow-2: var(--shadow-2);
  --shadow-3: var(--shadow-3);

  --breakpoint-sm: 30rem;   /* 480 */
  --breakpoint-md: 48rem;   /* 768 */
  --breakpoint-lg: 64rem;   /* 1024 */
  --breakpoint-xl: 80rem;   /* 1280 */

  --ease-out: cubic-bezier(0.2, 0, 0, 1);
  --ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
}

/* 3. Non-Tailwind scales used by the component CSS. */
:root {
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
  --space-16: 64px;
  --space-24: 96px;
  --control-sm: 36px;
  --control-md: 44px;
  --control-lg: 52px;
  --container: 1120px;
  --container-narrow: 480px;
  --z-sticky: 100;
  --z-header: 200;
  --z-overlay: 300;
  --z-modal: 400;
  --z-toast: 500;
  --z-signal: 600;
  --dur-fast: 120ms;
  --dur-base: 200ms;
  --dur-slow: 360ms;
  --dur-signal: 160ms;
}

body { background: var(--bg); color: var(--text); font-family: var(--font-sans); font-feature-settings: "tnum" 1; }
:focus-visible { outline: 3px solid var(--info); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
```

### 3. Component CSS

`components/bundle.css` in this design system is plain CSS on those variables (class prefix `zp-`, type classes `t-*`). Two ways to use it:

- **Fast (recommended for the demo):** paste it under the block above in `globals.css` and use the classes as in the previews. `.btn-primary` → `.zp-btn.zp-btn--primary`, `.btn-secondary` → `.zp-btn`, `.card` → `.zp-card`.
- **Tailwind-native:** rebuild each component with utilities from the theme (`bg-surface rounded-md shadow-[inset_0_0_0_1px_var(--border)] p-5`). The component guidelines give exact sizes.

The root element needs class `zp` (put it on `<body>`).

### 4. Ornament (`src/lib/ornament.ts`, core; `src/components/shell/Ornament.tsx`, #5)

One pure function `ornamentCells(fingerprintHex): Cell[]` and one component `<Ornament fingerprint size />` that renders the SVG. The algorithm is in the Ornament component guidelines. `fingerprint()` already exists in `src/lib/protocol.ts`. Add a unit test: the fingerprint `37661418 5395cd8c` must produce the pattern on the Pass artboard.

### 5. Screens → files → tickets

| Route / file | Ticket | Artboards |
|---|---|---|
| `/` | #5 shell | [Main](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Main), [Landing-Mobile-KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Mobile-KZ), [Landing-Desktop](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Desktop), [Landing-Desktop-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Desktop-EN) |
| `/o/[slug]` | #5 shell + #6 events, #6 events, #7 courses, #8 fundraisers + #9 spending, #8 fundraisers | [Offer-Event](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event), [Offer-Event-KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-KZ), [Offer-Event-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-EN), [Offer-Event-SoldOut](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-SoldOut), [Offer-Course](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Course), [Offer-Event-Desktop](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-Desktop), [Fund](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund), [Fund-Other-Browser](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-Other-Browser), [Fund-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-EN), [Fund-KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-KZ), [Fund-Desktop](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-Desktop) |
| `/pay/[orderId]` | #2 buy flow, #2 buy flow + #3 pass | [Pay-Awaiting](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting), [Pay-Seen](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Seen), [Pay-Paid](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Paid), [Pay-Underpaid](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Underpaid), [Pay-Expired](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Expired), [Pay-Paid-KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Paid-KZ), [Pay-Awaiting-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting-EN), [Pay-Awaiting-Desktop](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting-Desktop), [Sys-Order-404](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Sys-Order-404) |
| `/p/[orderId]` | #3 pass wallet | [Pass](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pass), [Pass-Missing](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pass-Missing) |
| `/my` | #3 pass wallet | [My-Passes](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-My-Passes), [My-Passes-Empty](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-My-Passes-Empty) |
| `/c/[challengeId]` | #4 challenges | [C-Signing](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Signing), [C-Success](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Success), [C-Already-Used](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Already-Used), [C-Wrong-Event](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Wrong-Event), [C-Bad-Signature](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Bad-Signature), [C-Not-Paid](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Not-Paid), [C-Expired](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Expired), [C-No-Pass](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-No-Pass), [C-Already-Used-KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Already-Used-KZ) |
| `/check/[offerId]` | #6 events | [Check-Idle](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Idle), [Check-Admitted](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Admitted), [Check-Denied](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Denied), [Check-Denied-KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Denied-KZ), [Check-Admitted-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Admitted-EN), [Check-Phone](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Phone) |
| `/course/[slug]` | #7 courses | [Course-Locked](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Course-Locked), [Course-Page](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Course-Page), [Course-File](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Course-File), [Course-Link](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Course-Link) |
| `/login` | #10 onboarding | [Org-Login](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Login) |
| `/dashboard/wallet` | #10 onboarding | [Org-Wallet](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Wallet), [Org-Wallet-States](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Wallet-States) |
| `/dashboard` | #5 shell | [Org-Dashboard](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Dashboard), [Org-Dashboard-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Dashboard-EN), [Org-Dashboard-Mobile](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Dashboard-Mobile) |
| `/dashboard/new/event` | #6 events | [Org-New-Event](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-New-Event) |
| `/dashboard/new/course` | #7 courses | [Org-New-Course](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-New-Course) |
| `/dashboard/new/fundraiser` | #8 fundraisers | [Org-New-Fundraiser](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-New-Fundraiser) |
| `/dashboard/spends` | #9 spending | [Org-Spends](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Spends) |
| `/o/[slug]/not-found` | #5 shell | [Sys-Offer-404](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Sys-Offer-404) |
| `error.tsx` | #5 shell | [Sys-Error](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Sys-Error) |
| `(shared)` | #5 shell, #2 buy flow, #8 fundraisers, #6 events | [Sys-Toasts](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Sys-Toasts), [Dark-Pay-Awaiting](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Pay-Awaiting), [Dark-Pay-Paid](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Pay-Paid), [Dark-Fund](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Fund), [Dark-Check-Idle](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Check-Idle), [Dark-Dashboard](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Dashboard) |

Per-screen notes:

- **/o/[slug] (#5 + slots).** Shell renders cover, header block and the sticky buy bar; slots render facts (event), contents (course), totals + donate + feed (fundraiser), spends (#9). On desktop the buy bar becomes the raised side card (380 px).
- **/pay/[orderId] (#2).** Single 480 px column. Order header (ornament 44 + title + pass no.) → stepper → status bar → state body. Poll every 2 s; the status bar is the live region. On `paid` render `PassView` + `BackupLinkBox` from #3 and move focus to the status bar.
- **/p/[orderId] and /my (#3).** Pass card, door instructions, backup box, payment details in a native `<details>`. Missing key → ghost pass + restore field.
- **/c/[challengeId] (#4).** No nav. Signing card for ≥ 400 ms, then a full-bleed result or a calm card by reason (table in ChallengeResult).
- **/check/[offerId] (#6).** Landscape first; QR plate left (55% of height), ring + instruction + last checks right; full-screen signal on result for 3 s. Request a wake lock.
- **/course/[slug] (#7).** Locked card with the pass row and one primary “Открыть курс”; unlocked content by kind; session note callout.
- **/login, /dashboard/wallet (#10).** Centred 440 px card; three-step wizard; binding result as an info or warning callout.
- **/dashboard (#5), /dashboard/new/* (#6 #7 #8), /dashboard/spends (#9).** 1120 px container; forms left (flex), live buyer preview right (400 px); tables become stacked cards below `bp-md`.

### 6. i18n

Strings in the mockups are final copy for EN and RU and a first pass for KZ (needs a native read). The Copy deck section lists them by screen; move them into `messages/{en,ru,kk}/<namespace>.json` of the owning ticket. Keys that already exist keep their names.

### 7. What is not in the schema

- A fundraiser **goal** is drawn only as an optional variant (FundTotals). The default design needs no new field.
- The event **venue** line reads from the description today; a `venue` field would let the pass card show it reliably.
- “Вход выполнен” on a pass needs the order API to expose `checkedInAt`.
- “Получить новую цену” on an expired quote starts a new order through `startPurchase`.


## Accessibility checklist

Target: WCAG 2.2 AA. Check each item before the video is recorded; the first eight are the ones most likely to break.

### Must pass

- [ ] **Contrast.** Only token pairs from the contrast table are used. No gold text on paper (`accent` is a fill; text uses `accent-text`). Muted text is `text-muted`, never an opacity.
- [ ] **Status is not colour alone.** Every badge, step and result has an icon and a word. Admitted/denied differ in shape and carry hatch bands on deny. “This is you” has a bar, a label and an icon.
- [ ] **Touch targets ≥ 44×44 px** on phones, including the header icon button, the eye button and the language button. 8 px between adjacent targets.
- [ ] **Focus is visible** on every interactive element: 3 px `info` outline, 2 px offset, never removed. Focus order follows reading order.
- [ ] **Live regions.** The payment status bar is `role="status"`; challenge and checker results are `role="alert"`; toasts are `status`/`alert`. Nothing announces more than once per change. The quote timer is not live.
- [ ] **Language.** `<html lang>` is `en`, `ru` or `kk` and changes with the switcher. Mixed-language fragments (“shielded ZEC”, “memo”) get `lang="en"`.
- [ ] **Text resize and long strings.** At 200% zoom and in Kazakh nothing is clipped or overlaps: buttons and badges wrap, rows grow, the buy bar stacks. Test `/o`, `/pay` and `/c` at 320 px width.
- [ ] **Reduced motion.** With `prefers-reduced-motion: reduce` no animation or transition runs; state is still clear from text.

### Structure and semantics

- [ ] One `<h1>` per page; headings do not skip levels. Landmarks: `header`, `main`, `footer`, `nav` with a label.
- [ ] Buttons are `<button>`, links are `<a href>`. “Открыть в кошельке” is a link to the `zcash:` URI.
- [ ] Every input has a visible `<label>`; hints and errors are linked with `aria-describedby`; invalid fields have `aria-invalid`.
- [ ] Icon-only buttons have `aria-label` in the page language. Decorative icons and cover bands are `aria-hidden`.
- [ ] Ornaments are `role="img"` with the fingerprint in the label; the hex fingerprint is always present as text.
- [ ] The QR code has a text alternative and both of its functions (open in wallet, copy request) are available as buttons.
- [ ] Tables use `<th scope>` and a caption; the who-sees-what table has column headers.
- [ ] The stepper is an ordered list with `aria-current="step"` on the current step.

### Behaviour

- [ ] Everything works with a keyboard alone, including the language sheet (focus trap, Esc closes, focus returns).
- [ ] Copy actions confirm with a toast and by changing the button label for 2 s.
- [ ] No time limit blocks a task: an expired quote still lets the person pay or get a new price; a stale door code explains how to rescan.
- [ ] Errors say what happened and what to do next, in the page language, next to the field or in the result card.
- [ ] The checker screen requests a wake lock and does not rely on sound; vibration and sound are additions.
- [ ] The backup link is masked by default and never appears in the page title or URL bar after import (the fragment is removed).

### Checked in the mockups

- All 38 token pairs in the contrast table meet their requirement in both themes (lowest text pair: 5.21:1, lowest boundary: 3.70:1).
- Kazakh variants exist for the landing, the event offer, the paid state, the fundraiser, a guest refusal and a checker denial; none truncates.
- Fonts cover ә ғ қ ң ө ұ ү һ і and ₸ (Geologica, Golos Text).


## Demo video storyboard

Three minutes, English voice-over, English interface (the judges read English). Show the language switch once, in scene 3: tap KZ, the offer page re-labels, tap EN again. Every frame is on the [Сторибоард page](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#page-story) of the canvas.

### How it should look on camera

- **Frame:** 1920×1080, 30 fps. Background behind device recordings: ink `#0E2233`. Captions: Geologica 600, 36 px, `#F6F4EF`, bottom left, one line.
- **Phone flows** (buy, pass, guest at the door, course, fundraiser): record a real phone or Chrome device mode at 390×844, shown at 70% of frame height (about 350×756 px on screen). Body text is then about 13 px on a 1080p frame: readable. Zoom to 150% on the three money shots: the stepper turning green, the backup link box, the “This is your donation” row.
- **Desktop flows** (organizer): browser window 1280×800 at 125% zoom, cropped to the content. Never show a real UFVK: use the seeded demo wallet and blur the field anyway.
- **Door:** the checker screen full frame (1024×768 scaled up), guest phone as picture-in-picture bottom right at 30% width. The flip to green and to red must be readable in a thumbnail.
- **Theme:** light. Language: EN. TESTNET badge visible in every shot.
- **Speed:** real time, except the block wait, sped up 4× with a visible “×4”.

### Scenes

#### 1. The problem and the promise (0:00–0:20)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-1-Problem)

**Voice-over.** Buying a ticket today means handing over your email, phone and card. ZPass sells tickets, courses and fundraisers for shielded ZEC and gives you an anonymous pass instead.

**On screen.**
- Title card, then the landing hero.
- The pass card is the hero object: hold it 2 s.

**How to record.** Title card at 1920×1080. Landing in a 1280 px browser window, zoom 125%.

**Artboards.** [Landing-Desktop-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Desktop-EN)

#### 2. Organizer: sign in, verify, create (0:20–0:45)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-2-Organizer)

**Voice-over.** An organizer signs in with Zcash, pastes a viewing key, and gets a verified badge: the profile address belongs to this wallet. Then creates an event priced in tenge.

**On screen.**
- Sign in with Zcash button (1 s).
- Blue “Address verified” callout: zoom in on it.
- Price field: 5 000 ₸ with the ≈ ZEC preview.

**How to record.** Browser window 1280×800, zoom 125%. Blur or crop the UFVK field: never show a real key.

**Artboards.** [Org-Login](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Login), [Org-Wallet-States](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Wallet-States), [Org-New-Event](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-New-Event)

#### 3. Buyer: QR, pay in Zingo, paid (0:45–1:10)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-3-Buy)

**Voice-over.** A buyer taps Buy. No form, no account. They scan the QR with Zingo on testnet. The payment shows up in seconds and confirms in one block. The pass is ready, with a backup link to keep.

**On screen.**
- Buy bar: 5 000 ₸ ≈ 0.01584862 ZEC.
- Stepper moves Waiting → Seen → Paid. Do not cut this: it is the proof it is live.
- Backup link box: hold 2 s.

**How to record.** Phone screen recording (390 pt wide) placed at 70% of frame height, wallet phone beside it. Real time, speed up the block wait 4× with a visible “×4” mark.

**Artboards.** [Offer-Event-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-EN), [Pay-Awaiting-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting-EN), [Pay-Seen](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Seen), [Pay-Paid](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Paid)

#### 4. Door: scan, green; scan again, red (1:10–1:30)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-4-Door)

**Voice-over.** At the door the checker shows a rotating code. The guest scans it and the browser signs a challenge. Green. The checker sees a pass number, nothing about the person. Scan again with the same pass: red, already used.

**On screen.**
- Tablet fills the frame when it flips: the colour change must be readable at thumbnail size.
- Same fingerprint ornament on the phone and on the tablet.
- Second scan: red with the hatch bands.

**How to record.** Tablet or laptop at 1024×768 filmed head-on or screen-recorded full frame. Phone picture-in-picture bottom right at 30% width.

**Artboards.** [Check-Idle](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Idle), [C-Success](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Success), [Check-Admitted-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Admitted-EN), [Check-Denied](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Denied)

#### 5. Course unlock and a verifiable donation (1:30–2:05)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-5-Course-Fund)

**Voice-over.** The same pass opens a course: one tap, one signature, the lesson appears. For a fundraiser a donor gives any amount and finds their own row in the public feed. Only their browser can tell which row is theirs.

**On screen.**
- Lock icon → lesson text: a hard cut reads best.
- Gold “This is your donation” row: zoom to 150%.
- Open the same page in a second browser: no highlight.

**How to record.** Phone recording. For the second browser use a desktop window side by side.

**Artboards.** [Course-Locked](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Course-Locked), [Course-Page](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Course-Page), [Fund-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-EN), [Fund-Other-Browser](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-Other-Browser)

#### 6. Spending report (2:05–2:30)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-6-Spends)

**Voice-over.** When the organizer spends from the wallet, the payment appears in the dashboard. They describe it, and donors see where the money went: raised, spent, remaining.

**On screen.**
- Type the description live: “2 used ThinkPad laptops”.
- Cut to the public page: Raised / Spent / Remaining bar.

**How to record.** Browser window 1280×800 for the dashboard, then the phone for the public page.

**Artboards.** [Org-Spends](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Spends), [Fund](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund)

#### 7. Who sees what, limits, link (2:30–3:00)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-7-Privacy)

**Voice-over.** Who sees what: the buyer holds the key. The organizer sees amounts, never names. The service holds a viewing key, so self-host if you do not want to trust us. The checker sees a pass number. This is testnet and unaudited. Try it at zpass.systm.kz.

**On screen.**
- The table, one row highlighted at a time with the voice-over.
- End card: URL, TESTNET badge, repository link.

**How to record.** Static card at 1920×1080. Keep the URL on screen for the last 4 s.

**Artboards.** [Landing-Desktop-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Desktop-EN)


## Ten changes to make first

Ranked by what they do for the three-minute video. Each can ship alone.

1. **Checker result as a full-screen signal.** One word at 88 px on a green or red field, circle-check or square-cross, hatch bands on deny, fingerprint ornament and counter. This is the frame people remember from the video. Owner: #6 events · `src/app/check/**`. Artboard: [Check-Admitted](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Admitted).
2. **The pass card as a ticket with the fingerprint ornament.** Navy ticket, tear line, ornament 84 px, pass no. in mono. Reused on /pay (paid), /p, /my and the landing hero. Gives the product a face. Owner: #3 pass wallet · `src/components/pass/PassView.tsx`, new `src/lib/ornament.ts`. Artboard: [Pass](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pass).
3. **/pay: stepper + status bar + “send exactly” amount.** Three-node stepper (waiting → seen → paid) with a live status bar; the ZEC amount in mono 30 px above a white QR plate; gold “Open in wallet”. The stepper turning green is the proof the payment is live. Owner: #2 buy flow · `src/components/pay/PayScreen.tsx`. Artboard: [Pay-Awaiting](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting).
4. **Backup link box, gold and loud, right after payment.** The only gold-tinted box: key icon, masked link, ink “Copy link” button, share, the paper-ticket warning. Calms down to “saved” after copying. Owner: #3 + #2 · `src/components/pass/BackupLinkBox.tsx`. Artboard: [Pay-Paid](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Paid).
5. **Tokens and fonts.** Paper / ink / gold / sky palette with light and dark; Geologica + Golos Text + JetBrains Mono with `cyrillic-ext`. Legacy aliases keep current classes working, so this can land first and alone. Owner: core + #5 · `src/app/globals.css`, `src/app/layout.tsx`. Artboard: [Main](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Main).
6. **Fundraiser: totals bar and the “this is you” row.** Raised / Spent / Remaining with one split bar; feed rows with ornaments; your row gold-tinted with a bar, a check and “Это ваш платёж”. Spends list with “без описания” visible. Owner: #8 fundraisers + #9 spending · `FundraiserSlot.tsx`, `SpendingSlot.tsx`. Artboard: [Fund](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund).
7. **Guest phone results at the door.** Full-bleed green “Добро пожаловать!” / red “Не принято” mirroring the checker; calm cards for not-paid and stale code; the “no pass in this browser” guide with two numbered steps. Owner: #4 challenges · `src/components/challenge/ChallengeResponder.tsx`. Artboard: [C-Success](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Success).
8. **Header: ticket mark, TESTNET badge, compact language button.** Logo mark replaces the amber square; TESTNET badge beside it on every page; on phones “My passes” becomes an icon and the language switcher one globe button, so 390 px fits in all three languages. Owner: #5 shell · `src/components/shell/Header.tsx`, `LanguageSwitcher.tsx`. Artboard: [Offer-Event-KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-KZ).
9. **Offer page: ornament cover, verified badge, sticky buy bar.** Cover band from the slug, organizer line with the blue “Адрес подтверждён” badge, facts with icons, and a bottom bar with 5 000 ₸ ≈ ZEC and one gold button. Owner: #5 shell + #6/#7 slots · `src/app/o/[slug]/page.tsx`. Artboard: [Offer-Event](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event).
10. **Organizer onboarding and dashboard.** Sign in with Zcash card, three-step wallet wizard ending in the verified callout, “what this key lets ZPass see” panel; dashboard with three stats, offers table with “Open door check”, orders table with the underpaid row tinted. Owner: #10 onboarding + #5 · `src/app/login/**`, `src/app/dashboard/**`. Artboard: [Org-Wallet-States](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Wallet-States).


## Copy deck (EN / RU / KZ)

Final copy for English and Russian. Kazakh is a careful first pass and needs a read by a native speaker before release; where the KZ cell is empty the string exists only on organizer screens that were not drawn in Kazakh. Strings are grouped by the screen where they first appear.

### Landing

| EN | RU | KZ |
|---|---|---|
| My passes | Мои пропуска | Менің рұқсаттарым |
| Tickets, courses and fundraisers for shielded ZEC | Билеты, курсы и сборы за shielded ZEC | Shielded ZEC-ке билеттер, курстар және қайырымдылық |
| A ticket with no name on it | Билет без имени | Аты жазылмаған билет |
| Pay in shielded ZEC and get an anonymous pass. It lives in your browser and proves access with a signature. No email, no account. | Оплатите в shielded ZEC и получите анонимный пропуск. Он хранится в вашем браузере и подтверждает доступ подписью. Без почты и аккаунта. | Shielded ZEC-пен төлеп, анонимді рұқсат алыңыз. Ол браузеріңізде сақталады және қолжетімділікті қолтаңбамен растайды. Поштасыз, аккаунтсыз. |
| Open the demo | Открыть демо | Демоны ашу |
| Sell with ZPass | Продавать через ZPass | ZPass арқылы сату |
| Zcash Meetup Almaty | Zcash-митап в Алматы | Алматыдағы Zcash митабы |
| 20 Dec, 19:00 · SmArt.Point | 20 декабря, 19:00 · SmArt.Point | 20 желтоқсан, 19:00 · SmArt.Point |
| Paid | Оплачен | Төленген |
| Event | Событие | Іс-шара |
| Pass no. | Пропуск № | Рұқсат № |
| How it works | Как это работает | Қалай жұмыс істейді |
| Pay in shielded ZEC | Оплатите в shielded ZEC | Shielded ZEC-пен төлеңіз |
| Scan the QR with a Zcash wallet. The payment is private and goes straight to the organizer. | Отсканируйте QR кошельком Zcash. Платёж приватный и уходит сразу организатору. | QR-ды Zcash әмиянымен сканерлеңіз. Төлем жеке және тікелей ұйымдастырушыға түседі. |
| Get an anonymous pass | Получите анонимный пропуск | Анонимді рұқсат алыңыз |
| A key pair is created in your browser. Only you hold it. No sign-up. | Пара ключей создаётся в вашем браузере. Она есть только у вас. Без регистрации. | Кілттер жұбы браузеріңізде жасалады. Ол тек сізде. Тіркелусіз. |
| Prove access with a signature | Подтвердите доступ подписью | Қолжетімділікті қолтаңбамен растаңыз |
| At the door or before a lesson your browser signs a one-time challenge. No name, no email. | На входе или перед уроком браузер подписывает одноразовый вызов. Без имени и почты. | Кіреберісте немесе сабақ алдында браузер бір реттік сұранысқа қол қояды. Атсыз, поштасыз. |
| Three things you can sell | Три вещи, которые можно продавать | Сатуға болатын үш нәрсе |
| Event tickets | Билеты на события | Іс-шара билеттері |
| Limited seats, one-time check-in at the door. | Ограниченное число мест, одноразовая отметка на входе. | Орын саны шектеулі, кіреберісте бір реттік белгі. |
| Courses and content | Курсы и контент | Курстар мен контент |
| A page, a file or a hidden link opens with your pass. | Страница, файл или скрытая ссылка открываются вашим пропуском. | Бет, файл немесе жасырын сілтеме рұқсатыңызбен ашылады. |
| Shielded payments for developers | Shielded-платежи для разработчиков | Әзірлеушілерге арналған shielded төлемдер |
| Fundraisers | Сборы | Қайырымдылық жинау |
| Any amount. Donors verify their own donation, spending is public. | Любая сумма. Донор проверяет свой платёж, траты публичны. | Кез келген сома. Донор өз төлемін тексереді, шығыстар ашық. |
| Laptops for the Talgar school coding club | Ноутбуки для школьного кружка программирования в Талгаре | Талғардағы мектеп бағдарламалау үйірмесіне ноутбуктер |
| Demo | Демо | Демо |
| Who sees what | Кто что видит | Кім нені көреді |
| Buyer | Покупатель | Сатып алушы |
| Own pass, own key, own payment | Свой пропуск, свой ключ, свой платёж | Өз рұқсаты, өз кілті, өз төлемі |
| Other buyers | Других покупателей | Басқа сатып алушыларды |
| Organizer | Организатор | Ұйымдастырушы |
| Amounts received, pass fingerprints | Суммы поступлений, отпечатки пропусков | Түскен сомалар, рұқсат таңбалары |
| Who paid: no name, email or sender address | Кто платил: нет имени, почты и адреса отправителя | Кім төлегенін: аты, поштасы, жіберуші мекенжайы жоқ |
| ZPass service | Сервис ZPass | ZPass сервисі |
| Organizer’s viewing key: their incoming and outgoing payments | Ключ просмотра организатора: его входящие и исходящие платежи | Ұйымдастырушының қарау кілті: оның кіріс және шығыс төлемдері |
| Buyer identity, the pass private key | Личность покупателя, приватный ключ пропуска | Сатып алушының жеке басын, рұқсаттың жеке кілтін |
| Door checker | Контролёр | Бақылаушы |
| “Pass no. … is valid” | «Пропуск № … действителен» | «№ … рұқсат жарамды» |
| Anything about the person | Ничего о человеке | Адам туралы ештеңе |
| Public | Публика | Жұртшылық |
| Fundraiser feed: amount, day, fingerprint; labelled spends | Ленту сбора: сумма, день, отпечаток; подписанные траты | Жинау таспасы: сома, күн, таңба; сипатталған шығыстар |
| Donors, spend recipients | Доноров, получателей трат | Донорларды, шығыс алушыларын |
| Blockchain | Блокчейн | Блокчейн |
| That a shielded transaction happened | Что была shielded-транзакция | Shielded транзакция болғанын |
| Sender, receiver, amount, memo | Отправителя, получателя, сумму, memo | Жіберушіні, алушыны, соманы, memo-ны |
| Honest limits. Testnet only. The backup link works like a paper ticket: whoever holds it can use the pass. The service stores the organizer’s viewing key. | Честные ограничения. Только тестнет. Ссылка-бэкап работает как бумажный билет: кто её держит, тот и пройдёт. Сервис хранит ключ просмотра организатора. | Шынайы шектеулер. Тек тестнет. Сақтық сілтеме қағаз билет сияқты: кімде болса, сол кіреді. Сервис ұйымдастырушының қарау кілтін сақтайды. |
| Testnet only · no accounts, no email | Только тестнет · без аккаунтов и почты | Тек тестнет · аккаунтсыз, поштасыз |
| For organizers | Организаторам | Ұйымдастырушыларға |
| Admitted | Вход разрешён | Кіруге рұқсат |
| The checker sees only the pass number | Контролёр видит только номер пропуска | Бақылаушы тек рұқсат нөмірін көреді |
| Privacy here is a table you can check, with its limits written down. | Приватность здесь описана таблицей, которую можно проверить, вместе с ограничениями. | Мұнда құпиялылық тексеруге болатын кестемен, шектеулерімен бірге сипатталған. |
| Testnet only. The service stores the organizer’s viewing key. Self-hosting removes that trust. | Только тестнет. Сервис хранит ключ просмотра организатора. Свой сервер снимает этот вопрос. | Тек тестнет. Сервис ұйымдастырушының қарау кілтін сақтайды. Өз серверіңіз бұл мәселені шешеді. |

### Offer

| EN | RU | KZ |
|---|---|---|
| by | организатор: | ұйымдастырушы: |
| Address verified | Адрес подтверждён | Мекенжай расталды |
| Sunday, 20 December, 19:00 | Воскресенье, 20 декабря, 19:00 | Жексенбі, 20 желтоқсан, 19:00 |
| SmArt.Point, 280 Baizakov St, Almaty | SmArt.Point, ул. Байзакова, 280, Алматы | SmArt.Point, Байзақов к-сі, 280, Алматы |
| 37 of 60 seats left | Осталось 37 из 60 мест | 60 орынның 37-сі қалды |
| An evening for people who build on Zcash in Kazakhstan: three short talks, a live shielded payment demo and tea. | Вечер для тех, кто строит на Zcash в Казахстане: три коротких доклада, живое демо shielded-платежа и чай. | Қазақстанда Zcash негізінде жасайтындарға арналған кеш: үш қысқа баяндама, shielded төлемнің тікелей демосы және шай. |
| Wallets on testnet: Zingo and Zkool | Кошельки в тестнете: Zingo и Zkool | Тестнеттегі әмияндар: Zingo және Zkool |
| Viewing keys for organizers | Ключи просмотра для организаторов | Ұйымдастырушыларға арналған қарау кілттері |
| Q&A with the Zcash KZ community | Вопросы и ответы с сообществом Zcash KZ | Zcash KZ қауымдастығымен сұрақ-жауап |
| Shielded ZEC. No account, no email. | Оплата в shielded ZEC. Без аккаунта и почты. | Shielded ZEC-пен төлем. Аккаунтсыз, поштасыз. |
| Buy a ticket | Купить билет | Билет сатып алу |
| 1 ZEC ≈ 315 485 ₸ · testnet, price is indicative | 1 ZEC ≈ 315 485 ₸ · тестнет, цена условная | 1 ZEC ≈ 315 485 ₸ · тестнет, баға шартты |
| Sold out | Мест нет | Орын қалмады |
| All 60 seats are taken | Все 60 мест заняты | Барлық 60 орын бос емес |
| All 60 seats are paid for. Orders started earlier can still complete. | Все 60 мест оплачены. Уже начатые заказы ещё могут завершиться. | Барлық 60 орын төленді. Бұрын басталған тапсырыстар әлі аяқталуы мүмкін. |
| Course | Курс | Курс |
| 6 lessons as one page, code samples included | 6 уроков одной страницей, с примерами кода | 6 сабақ бір бетте, код мысалдарымен |
| Open it as many times as you like | Открывайте сколько угодно раз | Қалағаныңызша аша беріңіз |
| From ZIP-321 payment requests to viewing keys and memo formats. For developers who know JavaScript and have never touched Zcash. | От платёжных запросов ZIP-321 до ключей просмотра и форматов memo. Для разработчиков, которые знают JavaScript и ещё не работали с Zcash. | ZIP-321 төлем сұрауларынан бастап қарау кілттері мен memo пішімдеріне дейін. JavaScript білетін, бірақ Zcash-пен жұмыс істемеген әзірлеушілерге. |
| Buy the course | Купить курс | Курсты сатып алу |
| Your pass is created in this browser. You will get a backup link after payment. | Пропуск создаётся в этом браузере. После оплаты вы получите ссылку-бэкап. | Рұқсат осы браузерде жасалады. Төлемнен кейін сақтық сілтеме аласыз. |

### Pay

| EN | RU | KZ |
|---|---|---|
| Price locked for | Цена зафиксирована ещё | Баға бекітілген, қалғаны |
| Send exactly | Отправьте ровно | Дәл осы соманы жіберіңіз |
| Scan with a Zcash wallet (Zingo, Zkool) | Отсканируйте кошельком Zcash (Zingo, Zkool) | Zcash әмиянымен сканерлеңіз (Zingo, Zkool) |
| Open in wallet | Открыть в кошельке | Әмиянда ашу |
| Copy payment request | Скопировать запрос на оплату | Төлем сұрауын көшіру |
| Keep the memo as is: it ties the payment to your pass. | Не меняйте memo: оно связывает платёж с вашим пропуском. | Memo-ны өзгертпеңіз: ол төлемді рұқсатыңызбен байланыстырады. |
| Waiting | Ждём платёж | Төлемді күтеміз |
| Seen | Платёж виден | Төлем көрінді |
| Underpaid | Недоплата | Толық төленбеді |
| Payment status | Статус оплаты | Төлем күйі |
| Waiting for your payment | Ждём ваш платёж | Төлеміңізді күтеміз |
| This page updates by itself. | Страница обновится сама. | Бет өзі жаңарады. |
| Payment seen. Waiting for a block | Платёж виден. Ждём блок | Төлем көрінді. Блокты күтеміз |
| About 30 seconds. Keep this page open. | Около 30 секунд. Не закрывайте страницу. | Шамамен 30 секунд. Бетті жаппаңыз. |
| Paid. Your pass is ready | Оплачено. Пропуск готов | Төленді. Рұқсат дайын |
| Block 3 412 761 · 0.01584862 ZEC | Блок 3 412 761 · 0.01584862 ZEC | Блок 3 412 761 · 0.01584862 ZEC |
| Underpaid: no pass yet | Недоплата: пропуск пока не выдан | Толық төленбеді: рұқсат әлі берілмеді |
| Received 0.01200000 of 0.01584862 ZEC | Получено 0.01200000 из 0.01584862 ZEC | 0.01584862 ZEC-тің 0.01200000-і алынды |
| The price lock has ended | Фиксация цены закончилась | Бағаны бекіту мерзімі аяқталды |
| You can still pay at the current rate. | Оплатить всё ещё можно по текущему курсу. | Ағымдағы бағам бойынша әлі төлеуге болады. |
| Testnet: TAZ is priced at the ZEC rate for demonstration only. | Тестнет: TAZ оценены по курсу ZEC условно, только для демонстрации. | Тестнет: TAZ тек көрсетілім үшін ZEC бағамымен шартты бағаланған. |
| Payment received | Платёж получен | Төлем алынды |
| Your pass appears here after one confirmation. | Пропуск появится здесь после одного подтверждения. | Рұқсат бір растаудан кейін осында пайда болады. |
| Save your backup link | Сохраните ссылку-бэкап | Сақтық сілтемені сақтаңыз |
| The pass lives only in this browser. This link restores it on any device. | Пропуск хранится только в этом браузере. Эта ссылка восстановит его на любом устройстве. | Рұқсат тек осы браузерде сақталады. Бұл сілтеме оны кез келген құрылғыда қалпына келтіреді. |
| Show link | Показать ссылку | Сілтемені көрсету |
| Copy link | Скопировать ссылку | Сілтемені көшіру |
| Share | Поделиться | Бөлісу |
| Anyone with this link can use your pass. Treat it like a paper ticket. | Любой, у кого есть ссылка, сможет пройти по вашему пропуску. Берегите её как бумажный билет. | Сілтемесі бар кез келген адам рұқсатыңызды пайдалана алады. Оны қағаз билеттей сақтаңыз. |
| I saved the link | Я сохранил(а) ссылку | Сілтемені сақтадым |
| Open my pass | Открыть пропуск | Рұқсатты ашу |
| Received | Получено | Алынды |
| Price | Цена | Баға |
| Missing | Не хватает | Жетіспейді |
| Send the difference to the same address. The pass appears when the total covers the price. | Отправьте разницу на тот же адрес. Пропуск появится, когда сумма покроет цену. | Айырманы сол мекенжайға жіберіңіз. Жалпы сома бағаны жапқанда рұқсат пайда болады. |
| Copy | Копировать | Көшіру |
| Open in wallet: 0.00384862 ZEC | Открыть в кошельке: 0.00384862 ZEC | Әмиянда ашу: 0.00384862 ZEC |
| There are no refunds on testnet demo. The organizer sees this order marked as underpaid. | В демо на тестнете возвратов нет. Организатор видит этот заказ с пометкой «недоплата». | Тестнеттегі демода қайтару жоқ. Ұйымдастырушы бұл тапсырысты «толық төленбеді» белгісімен көреді. |
| A late payment still counts if it covers the price at the current rate. To be safe, get a new price. | Поздний платёж засчитывается, если покрывает цену по текущему курсу. Надёжнее получить новую цену. | Кеш төлем ағымдағы бағам бойынша бағаны жапса, есептеледі. Сенімдірегі — жаңа баға алу. |
| Get a new price | Получить новую цену | Жаңа баға алу |
| Pay with Zcash | Оплата в Zcash | Zcash арқылы төлеу |
| Rate | Курс | Бағам |
| Address | Адрес | Мекенжай |

### Pass

| EN | RU | KZ |
|---|---|---|
| Your pass | Ваш пропуск | Сіздің рұқсатыңыз |
| At the door | На входе | Кіреберісте |
| Point your phone camera at the QR on the checker’s screen and open the link in this browser. Nothing to show, nothing to type. | Наведите камеру телефона на QR на экране контролёра и откройте ссылку в этом браузере. Ничего показывать и вводить не нужно. | Телефон камерасын бақылаушы экранындағы QR-ға бағыттап, сілтемені осы браузерде ашыңыз. Ештеңе көрсетудің де, терудің де қажеті жоқ. |
| Payment details | Детали платежа | Төлем мәліметтері |
| Block | Блок | Блок |
| Transaction | Транзакция | Транзакция |
| All passes in this browser | Все пропуска в этом браузере | Осы браузердегі барлық рұқсаттар |
| This pass is not in this browser | Этого пропуска нет в этом браузере | Бұл рұқсат осы браузерде жоқ |
| A pass lives in the browser where it was bought. Open your backup link here to restore it. | Пропуск хранится в браузере, где его купили. Откройте здесь свою ссылку-бэкап, чтобы восстановить его. | Рұқсат сатып алынған браузерде сақталады. Қалпына келтіру үшін сақтық сілтемеңізді осында ашыңыз. |
| Backup link | Ссылка-бэкап | Сақтық сілтеме |
| The part after # never leaves your device. | Часть после # не покидает ваше устройство. | # белгісінен кейінгі бөлік құрылғыңыздан шықпайды. |
| Restore the pass | Восстановить пропуск | Рұқсатты қалпына келтіру |
| The link is incomplete. Paste it whole, including the part after #. | Ссылка неполная. Вставьте её целиком, вместе с частью после #. | Сілтеме толық емес. Оны # белгісінен кейінгі бөлігімен бірге толық қойыңыз. |
| State: validation error | Состояние: ошибка проверки | Күй: тексеру қатесі |
| Passes in this browser | Пропуска в этом браузере | Осы браузердегі рұқсаттар |
| Donation | Донат | Қайырымдылық |
| Fundraiser | Сбор | Қайырымдылық жинау |
| Privacy Night Astana | Privacy Night в Астане | Астанадағы Privacy Night |
| Confirming | Подтверждается | Расталуда |
| Passes are stored in this browser only. Clearing site data removes them: keep your backup links. | Пропуска хранятся только в этом браузере. Очистка данных сайта удалит их: сохраните ссылки-бэкапы. | Рұқсаттар тек осы браузерде сақталады. Сайт деректерін тазалау оларды жояды: сақтық сілтемелерді сақтаңыз. |
| No passes in this browser yet | В этом браузере пока нет пропусков | Осы браузерде әзірге рұқсат жоқ |
| Passes you buy here or restore from a backup link will show up on this page. | Здесь появятся пропуска, купленные в этом браузере или восстановленные по ссылке-бэкапу. | Осы браузерде сатып алынған немесе сақтық сілтемемен қалпына келтірілген рұқсаттар осында пайда болады. |
| I have a backup link | У меня есть ссылка-бэкап | Менде сақтық сілтеме бар |

### Challenge

| EN | RU | KZ |
|---|---|---|
| Signing the challenge… | Подписываем вызов… | Сұранысқа қол қойылуда… |
| Your key never leaves this browser. | Ключ не покидает этот браузер. | Кілт осы браузерден шықпайды. |
| Welcome! | Добро пожаловать! | Қош келдіңіз! |
| Pass accepted. The checker’s screen shows it too. | Пропуск принят. Это видно и на экране контролёра. | Рұқсат қабылданды. Бұл бақылаушы экранында да көрінеді. |
| This pass has already been used to enter. | По этому пропуску уже прошли. | Бұл рұқсатпен бұрын кірген. |
| Used today at 19:42. One pass admits one person once. | Вход был сегодня в 19:42. Один пропуск — один вход. | Бүгін 19:42-де кірген. Бір рұқсат — бір кіру. |
| This pass is for a different event or course. | Этот пропуск на другое мероприятие или курс. | Бұл рұқсат басқа іс-шараға немесе курсқа арналған. |
| Check “My passes” for the right one. | Найдите нужный в «Моих пропусках». | Керегін «Менің рұқсаттарым» бөлімінен табыңыз. |
| The key in this browser does not match this pass. | Ключ в этом браузере не подходит к этому пропуску. | Осы браузердегі кілт бұл рұқсатқа сәйкес келмейді. |
| Open your backup link to restore the right key. | Откройте ссылку-бэкап, чтобы восстановить верный ключ. | Дұрыс кілтті қалпына келтіру үшін сақтық сілтемені ашыңыз. |
| This pass is not paid yet. | Пропуск ещё не оплачен. | Рұқсат әлі төленбеген. |
| Wait for the payment to confirm (about 30 seconds) and scan a new code. | Дождитесь подтверждения платежа (около 30 секунд) и отсканируйте новый код. | Төлем расталғанша күтіп (шамамен 30 секунд), жаңа кодты сканерлеңіз. |
| This code is stale. | Код устарел. | Код ескірген. |
| Door codes change every 45 seconds. Scan the one on the checker’s screen now. | Коды на входе меняются каждые 45 секунд. Отсканируйте тот, что сейчас на экране контролёра. | Кіреберістегі кодтар әр 45 секунд сайын өзгереді. Қазір бақылаушы экранында тұрғанын сканерлеңіз. |
| Not accepted | Не принято | Қабылданбады |
| Check the payment | Проверить оплату | Төлемді тексеру |
| No pass found in this browser | Пропуск не найден в этом браузере | Осы браузерде рұқсат табылмады |
| Your pass lives in the browser where you bought it. The camera may have opened a different one. | Пропуск хранится в браузере, где вы его купили. Камера могла открыть другой. | Рұқсат сатып алған браузеріңізде сақталады. Камера басқасын ашқан болуы мүмкін. |
| Open your backup link in this browser. | Откройте свою ссылку-бэкап в этом браузере. | Сақтық сілтемеңізді осы браузерде ашыңыз. |
| Scan the code on the checker’s screen again. | Отсканируйте код на экране контролёра ещё раз. | Бақылаушы экранындағы кодты қайта сканерлеңіз. |
| Paste a backup link | Вставить ссылку-бэкап | Сақтық сілтемені қою |
| Opened from Telegram or another app? Use “Open in browser” in its menu, then scan again. | Открылось в Telegram или другом приложении? Выберите в меню «Открыть в браузере» и отсканируйте снова. | Telegram немесе басқа қолданбада ашылды ма? Мәзірден «Браузерде ашу» тармағын таңдап, қайта сканерлеңіз. |

### Checker

| EN | RU | KZ |
|---|---|---|
| Door check | Проверка на входе | Кіреберістегі тексеру |
| 23 of 60 inside | Вошло 23 из 60 | 60-тан 23 кірді |
| Scan with your phone camera | Наведите камеру телефона | Телефон камерасын бағыттаңыз |
| New code in 32 s | Новый код через 32 с | Жаңа код 32 с кейін |
| The guest opens the link in the browser where the pass was bought. This screen turns green or red. | Гость открывает ссылку в браузере, где покупал пропуск. Этот экран станет зелёным или красным. | Қонақ сілтемені рұқсат сатып алған браузерде ашады. Бұл экран жасыл немесе қызыл болады. |
| Last checks | Последние проверки | Соңғы тексерулер |
| already used | уже прошли | бұрын кірген |
| This pass was already used at 19:42 | По этому пропуску уже прошли в 19:42 | Бұл рұқсатпен 19:42-де кірген |
| This pass is not paid yet | Пропуск ещё не оплачен | Рұқсат әлі төленбеген |
| This pass is for a different event | Этот пропуск на другое мероприятие | Бұл рұқсат басқа іс-шараға арналған |
| 24 of 60 inside | Вошло 24 из 60 | 60-тан 24 кірді |
| Next code in 2 s · tap to continue | Следующий код через 2 с · нажмите, чтобы продолжить | Келесі код 2 с кейін · жалғастыру үшін басыңыз |
| Denied | Вход запрещён | Кіруге тыйым |
| New code in 8 s | Новый код через 8 с | Жаңа код 8 с кейін |

### Course

| EN | RU | KZ |
|---|---|---|
| Locked | Закрыто | Жабық |
| This course opens with a pass | Курс открывается пропуском | Курс рұқсатпен ашылады |
| Your browser signs a one-time challenge with the pass key. It takes a second. | Браузер подпишет одноразовый вызов ключом пропуска. Это занимает секунду. | Браузер бір реттік сұранысқа рұқсат кілтімен қол қояды. Бұл бір секунд алады. |
| Open the course | Открыть курс | Курсты ашу |
| No pass in this browser? | Нет пропуска в этом браузере? | Осы браузерде рұқсат жоқ па? |
| Buy the course · 12 000 ₸ | Купить курс · 12 000 ₸ | Курсты сатып алу · 12 000 ₸ |
| Lesson 1. A payment request is a link | Урок 1. Платёжный запрос — это ссылка | 1-сабақ. Төлем сұрауы — бұл сілтеме |
| ZIP-321 describes a payment as a URI: an address, an amount and an optional memo. Wallets read it from a QR code. | ZIP-321 описывает платёж как URI: адрес, сумма и необязательное memo. Кошельки читают его из QR-кода. | ZIP-321 төлемді URI ретінде сипаттайды: мекенжай, сома және міндетті емес memo. Әмияндар оны QR-кодтан оқиды. |
| What goes into the memo | Что попадает в memo | Memo-ға не жазылады |
| Up to 512 bytes, encrypted for the receiver | До 512 байт, зашифровано для получателя | 512 байтқа дейін, алушы үшін шифрланған |
| ZPass writes ZPASS1:&lt;pubkey&gt; | ZPass записывает ZPASS1:&lt;pubkey&gt; | ZPass ZPASS1:&lt;pubkey&gt; жазады |
| Download the file | Скачать файл | Файлды жүктеу |
| The file is served only while your access session is open. | Файл отдаётся только пока открыта ваша сессия доступа. | Файл тек қолжетімділік сессияңыз ашық кезде беріледі. |
| Private link | Закрытая ссылка | Жабық сілтеме |
| Recording of the workshop, 1 h 48 min | Запись воркшопа, 1 ч 48 мин | Воркшоп жазбасы, 1 сағ 48 мин |
| Open the link | Открыть ссылку | Сілтемені ашу |
| Please keep this link to yourself: it is what you paid for. | Пожалуйста, не передавайте ссылку: вы заплатили именно за неё. | Сілтемені басқаларға бермеуіңізді өтінеміз: сіз дәл соған төледіңіз. |
| Access open until 20 Dec, 19:42 | Доступ открыт до 20 дек, 19:42 | Қолжетімділік 20 жел, 19:42 дейін ашық |
| Access stays open for 24 hours on this device. After that, sign again: it takes a second. | Доступ открыт 24 часа на этом устройстве. Потом подпишите снова: это секунда. | Қолжетімділік осы құрылғыда 24 сағат ашық. Содан кейін қайта қол қойыңыз: бұл бір секунд. |

### Fundraiser

| EN | RU | KZ |
|---|---|---|
| Raised | Собрано | Жиналды |
| Spent | Потрачено | Жұмсалды |
| Remaining | Остаток | Қалдығы |
| Spent 33% of raised | Потрачено 33% собранного | Жиналғанның 33%-ы жұмсалды |
| 23 donations · totals come from the organizer’s registered wallet | 23 поступления · итоги считаются по зарегистрированному кошельку организатора | 23 түсім · қорытынды ұйымдастырушының тіркелген әмияны бойынша есептеледі |
| Amount in tenge | Сумма в тенге | Теңгедегі сома |
| Donate | Задонатить | Қайырымдылық жасау |
| Donations | Поступления | Түсімдер |
| today | сегодня | бүгін |
| This is your donation | Это ваш платёж | Бұл сіздің төлеміңіз |
| 19 Dec | 19 дек | 19 жел |
| 18 Dec | 18 дек | 18 жел |
| Only this browser can tell which row is yours: it holds the key. | Какая строка ваша, видно только в этом браузере: ключ хранится здесь. | Қай жол сіздікі екенін тек осы браузер көреді: кілт осында сақтаулы. |
| Where the money went | На что потрачены средства | Қаражат неге жұмсалды |
| 2 used ThinkPad laptops | 2 ноутбука ThinkPad б/у | 2 қолданылған ThinkPad ноутбугі |
| block | блок | блок |
| Delivery Almaty → Talgar | Доставка Алматы → Талгар | Алматы → Талғар жеткізу |
| no description | без описания | сипаттамасыз |
| Recipient addresses are not shown. The report covers only the registered wallet. | Адреса получателей не показываются. Отчёт покрывает только зарегистрированный кошелёк. | Алушылардың мекенжайлары көрсетілмейді. Есеп тек тіркелген әмиянды қамтиды. |

### Organizer

| EN | RU | KZ |
|---|---|---|
| Organizer sign-in | Вход для организатора | Ұйымдастырушының кіруі |
| Sign in with your Zcash profile. We receive your profile address: no password, no email. | Войдите через свой профиль Zcash. Мы получим адрес из профиля: без пароля и почты. | Zcash профиліңіз арқылы кіріңіз. Біз профильдегі мекенжайды аламыз: құпиясөзсіз, поштасыз. |
| Sign in with Zcash | Войти через Zcash | Zcash арқылы кіру |
| Opens auth.zcash.me | Откроется auth.zcash.me | auth.zcash.me ашылады |
| or | или | немесе |
| No zcash.me profile? | Нет профиля zcash.me? | zcash.me профилі жоқ па? |
| Use the private sign-in link from the ZPass team. You will confirm your address by hand in the next step. | Используйте приватную ссылку входа от команды ZPass. Адрес вы подтвердите вручную на следующем шаге. | ZPass командасы берген жеке кіру сілтемесін пайдаланыңыз. Мекенжайды келесі қадамда қолмен растайсыз. |
| Private sign-in link | Приватная ссылка входа | Жеке кіру сілтемесі |
| Continue with the link | Продолжить по ссылке | Сілтемемен жалғастыру |
| Buying a ticket? You do not need to sign in. | Покупаете билет? Вход не нужен. | Билет сатып аласыз ба? Кіру қажет емес. |
| Connect your wallet | Подключите кошелёк | Әмиянды қосыңыз |
| ZPass watches incoming payments with a viewing key. It can never spend. | ZPass следит за поступлениями по ключу просмотра. Тратить он не может. | ZPass түсімдерді қарау кілті арқылы бақылайды. Ол жұмсай алмайды. |
| Viewing key | Ключ просмотра | Қарау кілті |
| Sync | Синхронизация | Синхрондау |
| Address binding | Привязка адреса | Мекенжайды байлау |
| Unified full viewing key (UFVK) | Unified full viewing key (UFVK) | Unified full viewing key (UFVK) |
| Starts with uviewtest1. In Zingo: Settings → Export viewing key. | Начинается с uviewtest1. В Zingo: Настройки → Экспорт ключа просмотра. | uviewtest1 деп басталады. Zingo-да: Баптаулар → Қарау кілтін экспорттау. |
| Scan from block (birthday) | Сканировать с блока (birthday) | Осы блоктан сканерлеу (birthday) |
| Default: current height minus 1000 | По умолчанию: текущая высота минус 1000 | Әдепкі: ағымдағы биіктік минус 1000 |
| Profile address to verify | Адрес профиля для проверки | Тексерілетін профиль мекенжайы |
| From your zcash.me profile | Из вашего профиля zcash.me | zcash.me профиліңізден |
| This is not a testnet viewing key. It must start with uviewtest1. | Это не ключ просмотра тестнета. Он должен начинаться с uviewtest1. | Бұл тестнеттің қарау кілті емес. Ол uviewtest1 деп басталуы керек. |
| Connect the wallet | Подключить кошелёк | Әмиянды қосу |
| Sync takes a few minutes. | Синхронизация займёт несколько минут. | Синхрондау бірнеше минут алады. |
| What this key lets ZPass see | Что этот ключ открывает сервису | Бұл кілт сервиске нені ашады |
| Incoming and outgoing payments of this wallet, with memos | Входящие и исходящие платежи этого кошелька, вместе с memo | Осы әмиянның кіріс және шығыс төлемдері, memo-мен бірге |
| It cannot spend. A viewing key only reads. | Тратить им нельзя. Ключ просмотра только читает. | Онымен жұмсау мүмкін емес. Қарау кілті тек оқиды. |
| It is never returned by the API or shown again. | Он не отдаётся через API и больше не показывается. | Ол API арқылы берілмейді және қайта көрсетілмейді. |
| Use a wallet made for this event. Self-hosting ZPass removes the need to trust the operator. | Заведите отдельный кошелёк под мероприятие. Свой сервер ZPass снимает вопрос доверия оператору. | Іс-шараға бөлек әмиян ашыңыз. ZPass-ты өз серверіңізде орналастырсаңыз, операторға сенудің қажеті болмайды. |
| State: syncing | Состояние: синхронизация | Күй: синхрондау |
| Syncing the wallet… | Синхронизируем кошелёк… | Әмиян синхрондалуда… |
| Block 3 412 400 of 3 412 760 · about 2 min left | Блок 3 412 400 из 3 412 760 · осталось около 2 мин | 3 412 760 блоктың 3 412 400-і · шамамен 2 мин қалды |
| You can create an offer while this finishes. | Можно создать предложение, пока идёт синхронизация. | Синхрондау жүріп жатқанда ұсыныс жасай аласыз. |
| State: verified | Состояние: подтверждено | Күй: расталды |
| Your zcash.me profile address belongs to this viewing key. Buyers will see the badge on your pages. | Адрес из профиля zcash.me принадлежит этому ключу просмотра. Покупатели увидят значок на ваших страницах. | zcash.me профиліндегі мекенжай осы қарау кілтіне тиесілі. Сатып алушылар беттеріңізде белгіні көреді. |
| Create the first offer | Создать первое предложение | Алғашқы ұсынысты жасау |
| State: not verified | Состояние: не подтверждено | Күй: расталмады |
| Address not verified | Адрес не подтверждён | Мекенжай расталмады |
| The profile address does not belong to this viewing key. The wallet works, but your pages will not show the badge. | Адрес из профиля не принадлежит этому ключу просмотра. Кошелёк работает, но значка на ваших страницах не будет. | Профильдегі мекенжай осы қарау кілтіне тиесілі емес. Әмиян жұмыс істейді, бірақ беттеріңізде белгі болмайды. |
| Use another viewing key | Указать другой ключ просмотра | Басқа қарау кілтін көрсету |
| Continue without the badge | Продолжить без значка | Белгісіз жалғастыру |
| Dashboard | Кабинет | Кабинет |
| Wallet synced · block 3 412 761 | Кошелёк синхронизирован · блок 3 412 761 | Әмиян синхрондалды · блок 3 412 761 |
| Paid orders | Оплаченные заказы | Төленген тапсырыстар |
| 23 tickets · 2 courses · 23 donations | 23 билета · 2 курса · 23 доната | 23 билет · 2 курс · 23 қайырымдылық |
| Need attention | Требуют внимания | Назар қажет |
| 1 underpaid · 1 unlabelled spend | 1 недоплата · 1 трата без описания | 1 толық төленбеген · 1 сипаттамасыз шығыс |
| Your offers | Ваши предложения | Ұсыныстарыңыз |
| Type | Тип | Түрі |
| Title | Название | Атауы |
| Open door check | Открыть проверку на входе | Кіру тексеруін ашу |
| Label spends | Подписать траты | Шығыстарды сипаттау |
| Recent orders | Последние заказы | Соңғы тапсырыстар |
| Pass | Пропуск | Рұқсат |
| Offer | Предложение | Ұсыныс |
| Status | Статус | Күйі |
| Received, ZEC | Получено, ZEC | Алынды, ZEC |
| memo: other key | memo: другой ключ | memo: басқа кілт |
| Seen, confirming | Виден, подтверждается | Көрінді, расталуда |
| You see amounts and pass fingerprints. There is no buyer name, email or sender address to see. | Вы видите суммы и отпечатки пропусков. Имени, почты и адреса отправителя нет. | Сіз сомалар мен рұқсат таңбаларын көресіз. Сатып алушының аты, поштасы, жіберуші мекенжайы жоқ. |
| Synced | Синхронизирован | Синхрондалды |
| 1 underpaid order and 1 spend without a description. | 1 недоплата и 1 трата без описания. | 1 толық төленбеген тапсырыс және 1 сипаттамасыз шығыс. |
| Review | Посмотреть | Қарау |
| 23 / 60 paid | 23 / 60 оплачено | 23 / 60 төленді |
| 2 paid | 2 оплачено | 2 төленді |
| New event | Новое событие | Жаңа іс-шара |
| Tickets with a seat limit and a one-time check-in at the door. | Билеты с лимитом мест и одноразовой отметкой на входе. | Орын шегі бар және кіреберісте бір рет белгіленетін билеттер. |
| An evening for people who build on Zcash in Kazakhstan… | Вечер для тех, кто строит на Zcash в Казахстане… | Қазақстанда Zcash негізінде жасайтындарға арналған кеш… |
| Description | Описание | Сипаттама |
| Markdown is supported. | Поддерживается Markdown. | Markdown қолдау көрсетіледі. |
| Price in tenge | Цена в тенге | Теңгедегі баға |
| Buyers pay in ZEC at the rate fixed for 20 minutes. This is not a settlement in tenge. | Покупатели платят в ZEC по курсу, зафиксированному на 20 минут. Это не расчёт в тенге. | Сатып алушылар 20 минутқа бекітілген бағаммен ZEC төлейді. Бұл теңгемен есеп айырысу емес. |
| Starts at | Начало | Басталуы |
| 20 Dec 2026, 19:00 | 20.12.2026, 19:00 | 20.12.2026, 19:00 |
| Astana time (UTC+5) | Время Астаны (UTC+5) | Астана уақыты (UTC+5) |
| Seats | Мест | Орын саны |
| Sales stop when all seats are paid. | Продажа остановится, когда все места оплачены. | Барлық орын төленгенде сату тоқтайды. |
| Enter at least 1 seat. | Укажите хотя бы 1 место. | Кемінде 1 орын көрсетіңіз. |
| Publish the event | Опубликовать событие | Іс-шараны жариялау |
| Cancel | Отмена | Болдырмау |
| After publishing you get a secret door-check link. Open it on the tablet at the entrance. | После публикации вы получите секретную ссылку проверки. Откройте её на планшете у входа. | Жариялағаннан кейін құпия тексеру сілтемесін аласыз. Оны кіреберістегі планшетте ашыңыз. |
| How buyers will see it | Как это увидят покупатели | Сатып алушылар қалай көреді |
| Page | Страница | Бет |
| File | Файл | Файл |
| Hidden link | Скрытая ссылка | Жасырын сілтеме |
| New course | Новый курс | Жаңа курс |
| Content that opens as many times as the buyer likes. | Контент, который покупатель открывает сколько угодно раз. | Сатып алушы қалағанынша аша алатын контент. |
| From ZIP-321 payment requests to viewing keys… | От платёжных запросов ZIP-321 до ключей просмотра… | ZIP-321 төлем сұрауларынан қарау кілттеріне дейін… |
| What the pass opens | Что открывает пропуск | Рұқсат нені ашады |
| Drop a file here or choose one | Перетащите файл сюда или выберите | Файлды осында сүйреңіз немесе таңдаңыз |
| Up to 50 MB. Stored on the ZPass server. | До 50 МБ. Хранится на сервере ZPass. | 50 МБ-қа дейін. ZPass серверінде сақталады. |
| Choose a file | Выбрать файл | Файл таңдау |
| Uploading: 3,0 of 4,2 MB | Загрузка: 3,0 из 4,2 МБ | Жүктелуде: 4,2 МБ-тың 3,0-і |
| Cancel upload | Отменить загрузку | Жүктеуді болдырмау |
| Publish the course | Опубликовать курс | Курсты жариялау |
| New fundraiser | Новый сбор | Жаңа жинау |
| Any amount from donors, a public feed and a public spending report. | Любая сумма от доноров, публичная лента и публичный отчёт о тратах. | Донорлардан кез келген сома, ашық таспа және ашық шығыс есебі. |
| We are buying four used laptops for the after-school coding club… | Покупаем четыре ноутбука б/у для школьного кружка программирования… | Мектептегі бағдарламалау үйірмесіне төрт қолданылған ноутбук сатып аламыз… |
| What becomes public: every incoming amount with its day and pass fingerprint, and every outgoing payment of this wallet with the description you give it. Unlabelled spends are shown as “no description”. | Что станет публичным: каждое поступление с днём и отпечатком пропуска и каждый исходящий платёж этого кошелька с вашим описанием. Траты без описания показываются как «без описания». | Не ашық болады: әр түсім күнімен және рұқсат таңбасымен, сондай-ақ осы әмиянның әр шығыс төлемі сіз берген сипаттамамен. Сипаттамасыз шығыстар «сипаттамасыз» деп көрсетіледі. |
| I understand that the spending report is public and covers only this wallet. | Я понимаю, что отчёт о тратах публичен и покрывает только этот кошелёк. | Шығыс есебі ашық екенін және тек осы әмиянды қамтитынын түсінемін. |
| Publish the fundraiser | Опубликовать сбор | Жинауды жариялау |
| Spending report | Отчёт о тратах | Шығыс есебі |
| Outgoing payments of your registered wallet. Describe each one: donors see the amount, block, transaction and your description. Recipient addresses stay private. | Исходящие платежи зарегистрированного кошелька. Опишите каждый: доноры видят сумму, блок, транзакцию и ваше описание. Адреса получателей остаются приватными. | Тіркелген әмиянның шығыс төлемдері. Әрқайсысын сипаттаңыз: донорлар соманы, блокты, транзакцияны және сипаттамаңызды көреді. Алушылардың мекенжайлары құпия қалады. |
| 1 spend has no description yet. It is already public as “no description”. | 1 трата пока без описания. Она уже видна публично как «без описания». | 1 шығыстың сипаттамасы әлі жоқ. Ол қазірдің өзінде «сипаттамасыз» деп ашық көрінеді. |
| Amount, ZEC | Сумма, ZEC | Сома, ZEC |
| Description (public) | Описание (публичное) | Сипаттама (ашық) |
| Choose a fundraiser | Выберите сбор | Жинауды таңдаңыз |
| What was it spent on? | На что потрачено? | Неге жұмсалды? |
| Save | Сохранить | Сақтау |

### System

| EN | RU | KZ |
|---|---|---|
| Offer not found | Предложение не найдено | Ұсыныс табылмады |
| This link does not lead to an active offer. Check it with the organizer. | Эта ссылка не ведёт на активное предложение. Уточните её у организатора. | Бұл сілтеме белсенді ұсынысқа апармайды. Оны ұйымдастырушыдан нақтылаңыз. |
| Order not found | Заказ не найден | Тапсырыс табылмады |
| We do not know this order. If you paid, your pass is still in “My passes”. | Мы не знаем такой заказ. Если вы платили, пропуск остался в «Моих пропусках». | Мұндай тапсырысты білмейміз. Төлеген болсаңыз, рұқсат «Менің рұқсаттарым» бөлімінде сақтаулы. |
| Something went wrong on our side | Что-то сломалось на нашей стороне | Біздің тарапта бірдеңе бұзылды |
| Your pass and payment are safe. Try again in a minute. | Ваш пропуск и платёж в безопасности. Попробуйте через минуту. | Рұқсатыңыз бен төлеміңіз қауіпсіз. Бір минуттан кейін қайталап көріңіз. |
| To the home page | На главную | Басты бетке |
| Try again | Попробовать снова | Қайталап көру |
| Link copied | Ссылка скопирована | Сілтеме көшірілді |
| Payment request copied | Запрос на оплату скопирован | Төлем сұрауы көшірілді |
| No connection. Retrying… | Нет связи. Пробуем снова… | Байланыс жоқ. Қайталап көрудеміз… |
| Retry | Повторить | Қайталау |
| Too many attempts. Wait a minute. | Слишком много попыток. Подождите минуту. | Тым көп әрекет. Бір минут күтіңіз. |
| Used at the door | Вход выполнен | Кіру орындалды |
| Backup link saved | Ссылка-бэкап сохранена | Сақтық сілтеме сақталды |

