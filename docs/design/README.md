# ZPass design system and mockups

Design only. Nothing in this folder is applied to the app: no changes to `src/`, `messages/` or `globals.css`. Builders implement from it, ticket by ticket.

- **Design system** (tokens, 29 components with live previews, brand rules): https://claude.ai/artifact/DK5aQgUE5oGiiAZ5Xc7J5t
- **Screens** (72 artboards: every screen and state, phone + desktop/tablet, RU with EN/KZ variants, dark theme, video storyboard): https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ

Both are private to the owner until shared from their page on claude.ai.

This is **version 2**, a full redesign: minimal, type-led, almost no outlines. It replaces version 1 (navy ticket, ornament, cream and gold). If you built anything from version 1, start with [What changed and why](#what-changed-and-why) and [Ten changes to make first](#ten-changes-to-make-first).

Contents: [Direction](#direction-the-number-is-the-ticket) · [What changed](#what-changed-and-why) · [Brand and voice](#brand) · [Colour](#colour) · [Typography](#typography) · [Layout, shape, motion](#layout-shape-motion) · [Components](#components) · [Screens](#screens) · [Implementation](#implementation-handoff) · [Accessibility](#accessibility-checklist) · [Storyboard](#demo-video-storyboard) · [First changes](#ten-changes-to-make-first) · [Copy deck](#copy-deck-en--ru--kz)

## Direction: the number is the ticket

Version 1 dressed the product up: a navy ticket with a tear line, a generated ornament, a cream-and-gold palette, a badge on everything, a card around everything. Version 2 takes all of that off. What is left is type on paper.

1. **One ground, one tonal step.** Content sits directly on the page. The only filled block on a screen is the pass (or, in the dashboard, the buyer preview). There are no cards, no outlines and no shadows.
2. **The pass is its number.** `3766 1418 5395 cd8c`: three quiet groups and a loud last one, the way people read a card number. It is the same on the buyer's phone, the door tablet and the organizer's table. No picture is needed to say “same pass”.
3. **The title is the status.** On /pay the headline reads “Ждём платёж”, then “Платёж виден”, then “Оплачено”. At the door one word fills the screen. State is said once, in the biggest type on the page.
4. **Ink acts, gold belongs.** The one primary button on a screen is ink. Zcash gold has a single meaning: “this is yours”, an 8 px mark beside your pass number and your row in a feed. Green, amber and red are words and dots, except at the door, where the whole screen turns green or red because that is how a checker reads it from two metres.

What it avoids: boxes inside boxes, pills, icon rows, tinted callouts, gradients, glows, decorative patterns, mono type used for atmosphere, and sentences that sell.

## What changed and why

The owner's verdict on version 1 was that it looked machine-made: decoration standing in for design. Version 2 is a redesign of every component and every artboard under one brief: minimalism, a strong typographic hierarchy, and as few outlines as possible. The rule applied to each element was “does this carry information the text does not?” If not, it went.

- **Removed:** the ornament and cover bands, the ticket shape (tear line, notches, navy ground), every card, outline and shadow (one shadow is left, for the toast and the language menu), pills and badges, 31 of 41 icons, tinted callouts, the info blue, the gold button, Geologica, the logo symbol, the QR centre logo, the countdown ring, stat cards, centred layouts.
- **Kept:** every screen and state, the three-language copy structure, one primary action per screen, mono for ZEC and pass numbers (never for ₸), WCAG AA in light and dark, full-bleed green and red at the door.
- **Numbers:** colour tokens 38 → 25; type families 3 → 2; radii 6 → 3; shadows 3 → 1; spacing steps 11 → 9; component CSS 33 KB → 22 KB.

| # | Screen | Before (v1) | After (v2) |
|---|---|---|---|
| 1 | [/pay, waiting](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting) | A header with an ornament, a numbered stepper, a status box with a spinner, a bordered card around the amount and QR, a logo inside the QR, a progress bar, a gold button, an outlined button, an info callout and a footnote: ten containers saying one thing. | The status is the title. Three segments, the amount, the QR on the page, one ink button, one text link, one note. |
| 2 | [/pay, paid](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Paid) | A green banner, a navy ticket with tear line and ornament, a gold-bordered warning box with a key icon and its own dark button, then a second gold button. | Title “Оплачено”, the pass as one tonal block with its number, the backup link as a plain section whose copy button is the only primary. |
| 3 | [Offer page](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event) | A decorative pattern band, an outlined type badge, a blue pill, an icon column, a blue callout, a floating rounded bar with three lines of price text. | Type word, title, organizer, facts as a list, prose, one note. The bar holds the price and one button. |
| 4 | [Pass](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pass) | The pass card repeated the event, sat above two more bordered cards and a gold box; “Ваш пропуск” was a heading above it. | The pass block opens the page. Sections under it are headings and text on the page. |
| 5 | [Door result](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Admitted) | Centred icon-in-a-circle, an 88 px word, an ornament tile, a meta strip; deny added hatch bands. | One word at 112 px, left-aligned, check or cross, the pass number, a thin line. Colour is kept because here it is the function. |
| 6 | [Guest phone](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Success) | “Добро пожаловать!” with an icon circle, centred, ornament below. | “Проходите”, anchored to the bottom, same number as the tablet. |
| 7 | [Fundraiser](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund) | Cover band, a card with three stats and swatches, a card for the donation form, cards for the feed with ornaments and a gold-tinted row, a callout. | One big number, a 4 px bar, two lines; an underlined amount field; rows with hairlines; the gold mark on your row. |
| 8 | [Landing](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Desktop) | A rotated ticket with a floating “admitted” chip, three bordered step cards, three cards with pattern covers, a boxed table with eye icons, a callout titled “Честные ограничения”. | A 72 px headline, one button, the pass block. Sections as title-left, content-right rows on a 12-column grid. |
| 9 | [Dashboard](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Dashboard) | Two pills under the title, three stat cards with icons, boxed tables with outlined type badges, ornaments in rows, outlined small buttons, a tinted warning row. | Status words, three figures in a row, frameless tables, text-link actions. |
| 10 | [Organizer forms](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-New-Event) | A bordered form card with outlined inputs, a preview card with a pattern cover, a callout with a door icon. | Label + underline fields on the page, the buyer preview as the one tonal block, one note. |

**Copy.** Shorter and plainer. The main rewrites (RU; EN and KZ follow in the copy deck):

| Where | Before | After |
|---|---|---|
| Landing lead | Оплатите в shielded ZEC и получите анонимный пропуск. Он хранится в вашем браузере и подтверждает доступ подписью. Без почты и аккаунта. | Оплатите в shielded ZEC и получите анонимный пропуск: ключ в вашем браузере. Без почты и аккаунта. |
| Landing section | Три вещи, которые можно продавать | Что можно продавать |
| Landing limits | Честные ограничения. … | Ограничения (a heading, then the same facts) |
| /pay awaiting | stepper “Ждём платёж” + box “Ждём ваш платёж / Страница обновится сама.” | title “Ждём платёж” + “Страница обновится сама.” |
| /pay paid | Оплачено. Пропуск готов | Оплачено |
| /pay expired | Фиксация цены закончилась | Цена устарела |
| /pay timer | Цена зафиксирована ещё 18:42 | Цена держится ещё 18:42 |
| Memo note | Не меняйте memo: оно связывает платёж с вашим пропуском. + separate testnet paragraph | Не меняйте memo: по нему платёж находит ваш пропуск. Тестнет: TAZ оценены как ZEC, для демо. |
| Backup warning | Любой, у кого есть ссылка, сможет пройти по вашему пропуску. Берегите её как бумажный билет. | У кого ссылка, тот и пройдёт. Храните её как бумажный билет. |
| Backup checkbox | Я сохранил(а) ссылку | Я сохранил ссылку |
| Guest admitted | Добро пожаловать! | Проходите |
| Door instruction | Гость открывает ссылку в браузере, где покупал пропуск. | Откройте ссылку в браузере, где покупали пропуск. (addressed to the guest, who is the one reading it) |
| Identifier | отпечаток / Пропуск № | номер пропуска / Ваш пропуск |
| Donate button | Задонатить | Поддержать |
| Your feed row | Это ваш платёж | Ваш платёж |
| Spends heading | На что потрачены средства | На что потрачено |
| Verified | Покупатели увидят значок на ваших страницах. | Покупатели увидят отметку на ваших страницах. |
| Error page | Что-то сломалось на нашей стороне | Что-то сломалось у нас |


## Brand

**Name.** ZPass: capital Z, capital P, one word. Not “Zpass”, “ZPASS” or “Z-Pass”. In Russian and Kazakh text the name stays in Latin letters and is not declined.

**Logo.** The word “ZPass” in Golos Text 600. No symbol. See the Logo component.

**Vocabulary.** One word per thing, in every language:

| Thing | EN | RU | KZ |
|---|---|---|---|
| Pass | pass | пропуск | рұқсат |
| Its identifier | pass number | номер пропуска | рұқсат нөмірі |
| Backup link | backup link | ссылка-бэкап | сақтық сілтеме |
| Door checker | checker | контролёр | бақылаушы |
| Offer | event / course / fundraiser | событие / курс / сбор | іс-шара / курс / жинау |
| Organizer | organizer | организатор | ұйымдастырушы |

“Shielded”, “memo”, “ZEC”, “testnet/тестнет” and “UFVK” are not translated. Version 1 called the identifier a “fingerprint/отпечаток”; buyers now see only “номер пропуска”.

## Voice

ZPass speaks like a calm person at a registration desk: short, concrete, never selling.

| Rule | Do | Do not |
|---|---|---|
| Say what happens | “Платёж виден” / “Payment seen” | “Обработка транзакции…” |
| The title carries the state | “Оплачено” | “Оплачено. Пропуск готов” plus a badge plus a banner |
| Name things by what people see | “ссылка-бэкап”, “пропуск”, “контролёр” | “приватный ключ Ed25519”, “challenge”, “nonce” |
| Give the next step | “Откройте ссылку-бэкап в этом браузере.” | “Ошибка: ключ не найден (404)” |
| Privacy as fact | “Без аккаунта и почты.” | “Вас никто не отследит”, “100% анонимно”, “честные ограничения” |
| Limits, plainly | “У кого ссылка, тот и пройдёт.” | hiding that the service holds the organizer's viewing key |
| Address | Russian “вы” (lower case), Kazakh “сіз”, English “you” | “ты”, slang, crypto jargon |
| Endings | full stop | exclamation marks, anywhere |

**Length.** A title is one to three words. A supporting sentence is one sentence. A note is at most two. If a screen needs a paragraph to be understood, the screen is wrong.

**Numbers.** Tenge: `5 000 ₸`, thin no-break space, sign after the number, never in mono. ZEC: 8 decimals with a point, `0.01584862 ZEC`, in mono (4 decimals in totals). Converted figures start with “≈”. Pass numbers: 16 hex characters in groups of four, lower case. Public feeds show the day only.

**Sentence case everywhere.** No all-caps, including `testnet`.

## Colour

25 tokens (version 1 had 38). Neutrals carry everything; colour is information.

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | #FCFCFA | #0F0F0E | Page ground. Almost everything sits directly on it. |
| `surface` | #F2F2EE | #1B1B19 | The one tonal step: pass block, secondary button, code well, skeleton. Never nested inside itself. |
| `surface-strong` | #E7E7E1 | #2A2A27 | Hover/pressed of surface, the track of a progress line. |
| `line` | #E2E2DC | #2B2B28 | Hairline between list rows and table rows, top edge of the sticky buy bar. Decorative: never a control boundary. |
| `line-strong` | #85857E | #7E7E76 | Field underline and checkbox edge: the only control boundaries in the system. 3:1 on bg and surface. |
| `text` | #151514 | #F3F3EF | Text, icons, links. |
| `text-muted` | #5E5E58 | #A6A69E | Secondary text, labels, the first three groups of a pass number. |
| `action` | #151514 | #F3F3EF | Fill of the one primary button on a screen, selected chip, toast ground. |
| `action-hover` | #33332F | #FFFFFF | Primary button hover / pressed. |
| `action-ink` | #FCFCFA | #151514 | Label on action fill. |
| `accent` | #F4B728 | #F4B728 | Zcash gold. One meaning only: “this is yours” (the marker beside your pass number and your row in a feed). Never a button, never text on light. |
| `accent-text` | #7A5600 | #F4B728 | Gold as text, for the words next to the marker. |
| `success` | #17663F | #62CC97 | Paid, admitted, verified. |
| `warning` | #8C4A00 | #F3A45F | Underpaid, unverified address, “no description”. |
| `danger` | #B3261E | #FF8F85 | Denied, validation error. |
| `qr-plate` | #FFFFFF | #FFFFFF | Ground under a QR. White in both themes so wallets and cameras can scan it. |
| `qr-ink` | #151514 | #151514 | QR modules. |
| `signal-admit` | #12693C | #12693C | Door check: full-screen “admitted”. Same in both themes. |
| `signal-deny` | #B3261E | #B3261E | Door check: full-screen “denied”. Same in both themes. |
| `signal-ink` | #FFFFFF | #FFFFFF | Text on signal grounds. |
| `status-awaiting` | → text-muted | → text-muted | Payment status: waiting for a payment. |
| `status-seen` | → text | → text | Payment status: seen in mempool, waiting for a block. |
| `status-paid` | → success | → success | Payment status: confirmed, pass issued. |
| `status-underpaid` | → warning | → warning | Payment status: confirmed but below the price. |
| `status-expired` | → text-muted | → text-muted | Quote expired (order still payable at the current rate). |

**Rules.**
- `surface` is the only tonal step. It is never nested and never used as a card around a section.
- `line` separates rows. It never draws a box.
- `line-strong` is the field underline and the checkbox edge: the only control boundaries.
- `action` fills one button per screen.
- `accent` means “yours” and nothing else. It is never a button, a link, a heading or a background.
- `success` / `warning` / `danger` colour a word and its 6 px dot, or a heading. They are not backgrounds, except `signal-*` at the door.
- There are no tints (`*-soft`), no info blue, no separate pass colours. Links are `text`, underlined.
- Light is the default and the theme the demo is recorded in (phones, daylight, a venue entrance). Dark is the same system with the neutrals swapped.

### Payment status

| Status | Token | Title on /pay (RU) | In a row |
|---|---|---|---|
| awaiting | `status-awaiting` | Ждём платёж | muted dot · Ждёт оплаты |
| seen | `status-seen` | Платёж виден | pulsing ink dot · Подтверждается |
| paid | `status-paid` | Оплачено | green dot · Оплачен |
| underpaid | `status-underpaid` | Недоплата | amber dot · Недоплата |
| quote expired | `status-expired` | Цена устарела | (the order stays awaiting) |

### Contrast (WCAG 2.2 AA)

Computed from the token values. Text needs 4.5:1; control boundaries and focus rings need 3:1.

| Pair | Tokens | Light | Dark | Required |
|---|---|---|---|---|
| Text on page | `text` on `bg` | 17.79 | 17.24 | 4.5:1 |
| Text on tonal block | `text` on `surface` | 16.28 | 15.51 | 4.5:1 |
| Secondary text on page | `text-muted` on `bg` | 6.35 | 7.83 | 4.5:1 |
| Secondary text on tonal block | `text-muted` on `surface` | 5.81 | 7.04 | 4.5:1 |
| Primary button label | `action-ink` on `action` | 17.79 | 16.43 | 4.5:1 |
| Primary button label, hover | `action-ink` on `action-hover` | 12.35 | 18.27 | 4.5:1 |
| “Yours” words on page | `accent-text` on `bg` | 6.47 | 10.64 | 4.5:1 |
| “Yours” words on tonal block | `accent-text` on `surface` | 5.92 | 9.57 | 4.5:1 |
| Success text on page | `success` on `bg` | 6.79 | 9.68 | 4.5:1 |
| Success text on tonal block | `success` on `surface` | 6.22 | 8.71 | 4.5:1 |
| Warning text on page | `warning` on `bg` | 6.61 | 9.39 | 4.5:1 |
| Warning text on tonal block | `warning` on `surface` | 6.05 | 8.45 | 4.5:1 |
| Error text on page | `danger` on `bg` | 6.36 | 8.69 | 4.5:1 |
| Error text on tonal block | `danger` on `surface` | 5.82 | 7.82 | 4.5:1 |
| QR modules on plate | `qr-ink` on `qr-plate` | 18.27 | 18.27 | 4.5:1 |
| Checker admitted text | `signal-ink` on `signal-admit` | 6.75 | 6.75 | 4.5:1 |
| Checker denied text | `signal-ink` on `signal-deny` | 6.54 | 6.54 | 4.5:1 |
| Field underline on page | `line-strong` on `bg` | 3.62 | 4.69 | 3:1 |
| Field underline on tonal block | `line-strong` on `surface` | 3.31 | 4.22 | 3:1 |
| Focus ring on page | `text` on `bg` | 17.79 | 17.24 | 3:1 |

The gold marker is 1.75:1 on the light ground. That is allowed because it never carries meaning alone: it is always followed by the words “Ваш пропуск” / “Ваш платёж” in `accent-text` (6.5:1).

## Typography

Two families (version 1 had three).

| Role | Face | Why |
|---|---|---|
| Everything | **Golos Text** 400 / 500 / 600 | Drawn for Cyrillic first, with the Kazakh letters ә ғ қ ң ө ұ ү һ і and the tenge sign. Even rhythm in long Kazakh words, clear at 12 px, and enough character at 112 px to carry a door screen without a display face. |
| Numbers that are data | **JetBrains Mono** 400 / 500 | ZEC amounts, pass numbers, addresses, txids, block heights. Nothing else. |

Both are OFL and on Google Fonts. JetBrains Mono does not cover Kazakh or ₸: **never set ₸ or running text in mono.** Mono is not used for labels, captions or “technical” flavour, with one exception: the tiny state captions on spec artboards.

**Golos Text**

| Style | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|
| `t-display-xl` | 72 / 72 | 600 | -0.035em | Desktop landing headline only. |
| `t-display-lg` | 44 / 48 | 600 | -0.03em | Desktop page titles, door headline. |
| `t-display-md` | 32 / 36 | 600 | -0.025em | Phone page title. On /pay the title is the status. |
| `t-title-lg` | 24 / 30 | 600 | -0.02em | Offer title on phones, section titles on desktop. |
| `t-title-md` | 19 / 26 | 600 | -0.01em | Section titles on phones. |
| `t-title-sm` | 17 / 24 | 600 | -0.005em | Row titles, the ₸ price in the buy bar. |
| `t-body-lg` | 17 / 26 | 400 | 0 | Lead paragraph, course prose, field values. |
| `t-body` | 15 / 22 | 400 | 0 | Default text. |
| `t-body-strong` | 15 / 22 | 600 | 0 | Emphasis, button labels. |
| `t-body-sm` | 13 / 18 | 400 | 0 | Hints, meta, table cells. |
| `t-label` | 13 / 16 | 500 | 0 | Field labels, column heads, status words. Sentence case. |
| `t-caption` | 12 / 16 | 400 | 0 | Fine print. Minimum size. |
| `t-signal` | 112 / 104 | 600 | -0.04em | Door result word on the tablet. Nothing else uses it. |

**JetBrains Mono**

| Style | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|
| `t-amount-xl` | 28 / 36 | 500 | -0.03em | The ZEC amount to send on /pay. |
| `t-pass` | 22 / 28 | 500 | -0.02em | The pass number on the pass block. |
| `t-amount` | 15 / 22 | 400 | 0 | ZEC amounts in rows and tables. |
| `t-code` | 13 / 20 | 400 | 0 | Pass numbers in rows, addresses, txids, backup link. |

**Rules.**
- Hierarchy comes from size and weight, in big steps: 32 → 19 → 15 → 13 on a phone. Two weights do most of the work (400 and 600); 500 is for labels and status words.
- One `t-display-*` per screen. It is the page title, and on /pay and /c it is the state.
- Minimum 12 px; body 15 px; field values 17 px (no iOS zoom).
- Headings `text-wrap: balance`; running text under 34em.
- Tabular digits everywhere (`font-variant-numeric: tabular-nums`).
- Design for Kazakh: labels are 20–40% longer than Russian. Buttons wrap to two lines; nothing truncates except mono strings (addresses, links).
- No all-caps, no letter-spaced Cyrillic, no eyebrow labels above headings (the offer type above a title is data, not decoration).

## Layout, shape, motion

**Spacing:** `space-1` 4, `space-2` 8, `space-3` 12, `space-4` 16, `space-6` 24, `space-8` 32, `space-12` 48, `space-16` 64, `space-24` 96. Tight inside a group (4–12), generous between groups (32 on phones, 48 on desktop). Space does the separating that borders did in version 1.

**Grid.** Phones: one column, 24 px gutters (342 px of content at 390). Desktop: 12 columns, 24 px gutters, 1120 px, 48 px page margins. Content takes columns 1–7; a secondary column takes 9–12; column 8 stays empty. Section titles on the landing take columns 1–4 with content in 5–12. Buyer flows (/pay, /p, /c, /course) stay in a single 440 px column on every screen. Everything is left-aligned; nothing is centred except a QR on the checker's phone.

**Radius:** `radius-sm` 4, `radius-md` 8, `radius-lg` 12. No pills.

**Borders.** None around anything. A 1 px `line` between rows of a list or table and on top of the sticky buy bar; a 1 px `line-strong` under a field; a checkbox edge.

**Elevation.** One shadow, `shadow-overlay`, for the two things that float: the toast and the language menu.

**Sizes.** Controls 36 / 44 / 52 px; 44 px is the minimum touch target.

**Breakpoints:** `bp-md` 768px (Tablet: two-column offer page, door check landscape); `bp-lg` 1024px (Laptop: dashboard tables, 12-column grid).

**Z-index:** `z-sticky` 100, `z-overlay` 300, `z-toast` 500, `z-signal` 600.

### Motion

| Token | Value | Use |
|---|---|---|
| `dur-fast` | 120ms | Hover, press, focus. |
| `dur-base` | 200ms | Status word change, toast. |
| `dur-signal` | 160ms | Door screen flip. Fast on purpose: the queue is waiting. |
| `ease-out` | cubic-bezier(0.2, 0, 0, 1) | Everything. |

- The one authored moment: the /pay title and its segment change (cross-fade, `dur-base`), and the door screen flipping colour (`dur-signal`).
- Waiting: the current segment and the “confirming” dot pulse in opacity (1.2 s). A 16 px spinner only while signing.
- No entrance animations, no hover lifts, no press scale, no skeleton shimmer.
- **Reduced motion:** nothing animates; the text already carries the state.

### Icons

Ten stroke icons (see the Icons component). No icon in buttons, status words, headings, meta rows, notes or the header. No emoji.

## Components

All component styles are one stylesheet, `components/bundle.css` in the design system (class prefix `zp-`, token variables only). The table is the inventory; exact anatomy, sizes and states follow.

| Component | Group | What it is | Maps to |
|---|---|---|---|
| Logo | Brand | The logo is the word “ZPass” set in Golos Text 600. There is no symbol. | src/components/shell/Header.tsx (#5), src/app/favicon.ico |
| PassNumber | Brand | A pass is identified by its number: 16 hex characters in four groups, the first three quiet and the last one loud. It replaces the ornament. | new: src/components/shell/PassNumber.tsx (core/#5); used by #2 #3 #4 #6 #8. Delete the planned ornament. |
| Icons | Brand | Ten stroke icons. Everything else is a word. | inline SVG (10 paths, see ui helper); do not add lucide-react for this |
| Button | Actions | Three kinds: primary (filled, one per screen), default (tonal) and text (underlined). None has an outline. | src/app/globals.css (.btn-primary, .btn-secondary → these), all tickets |
| LanguageSwitcher | Actions | Three codes as plain text: EN RU KZ. The current one is in text colour, the others muted. | src/components/shell/LanguageSwitcher.tsx (#5) |
| Field | Forms | A field is a label, a value on an underline, and one line of help. No box. | dashboard forms: #6 #7 #8 #9 #10; /p restore field (#3) |
| AmountInput | Forms | The tenge amount is typed big; the ZEC equivalent sits at the right in mono. | src/components/slots/FundraiserDonate.tsx (#8), dashboard/new/* price fields |
| Choice | Forms | Checkbox and tabs. The checkbox is the only outlined shape in the system. | dashboard/new/course (#7), /pay paid state (#2) |
| Status | Status | A status is a 6 px dot and a word. It replaces every badge and pill. | src/components/pass/StatusBadge.tsx (#3), offer header (#5), dashboard (#5) |
| PaymentStepper | Status | On /pay the status is the page title. Under it, three segments and three words show the path. | src/components/pay/PayScreen.tsx (#2) |
| Note | Status | A note is a sentence, not a box. It replaces callouts. | all tickets |
| Toast | Status | A short confirmation at the bottom of the screen. The only shadowed element besides the language menu. | src/components/pass/BackupLinkBox.tsx (#3), src/components/pay/PayScreen.tsx (#2) |
| PriceBlock | Payment | The price in tenge, big, with the ZEC equivalent under it in mono. In a sticky bar on phones, in the right column on desktop. | src/components/slots/BuyButton.tsx (#5), src/components/pay/PayScreen.tsx (#2) |
| QrPayment | Payment | The amount to send, the QR and how long the price holds. On a light page the QR has no plate; on a dark page it sits on a white one. | src/components/pay/PayScreen.tsx (#2) |
| PassCard | Pass | The pass is the one tonal block on a page: what it opens, and its number. No ticket shape. | src/components/pass/PassView.tsx (#3); reused by /pay paid (#2) and landing (#5) |
| PassRow | Pass | A row in “My passes”: title, type and number, status at the right. | src/components/pass/MyPasses.tsx (#3) |
| BackupLinkBox | Pass | The backup link section: a heading, one sentence, the masked link and one button. Not a coloured box. | src/components/pass/BackupLinkBox.tsx (#3), shown by #2 on paid |
| ChallengeResult | Door | What the guest sees on their phone after scanning the door code: full green, full red, or a plain page with what to do. | src/components/challenge/ChallengeResponder.tsx, src/app/c/[challengeId]/page.tsx (#4) |
| CheckerSignal | Door | The door tablet after a scan: one word on a full-screen green or red field, readable from across the room. | src/app/check/** (#6) |
| Countdown | Door | When the next door code arrives: a sentence and a 2 px line. It replaces the ring. | src/app/check/** (#6) |
| FundTotals | Fundraiser | Raised is the number. Spent and remaining are two plain lines under a 4 px bar. | src/components/slots/FundraiserSlot.tsx (#8), src/components/slots/SpendingSlot.tsx (#9) |
| DonationRow | Fundraiser | A row in the public feed: pass number, amount, day. Your own row carries the gold marker. | src/components/slots/FundraiserSlot.tsx (#8) |
| SpendRow | Fundraiser | A row in the spending report: what it was for, block and transaction, amount. | src/components/slots/SpendingSlot.tsx, src/app/dashboard/spends/** (#9) |
| Header | Layout | Wordmark, the network label, one or two links and the language. No border under it. | src/components/shell/Header.tsx, Footer.tsx (#5) |
| OfferHeader | Layout | The top of an offer page: type, title, organizer, then facts as a two-column list. No cover image. | src/app/o/[slug]/page.tsx (#5), slots: EventSlot (#6), CourseSlot (#7), FundraiserSlot (#8) |
| Surface | Layout | There are two surfaces: the page, and one tonal block. Cards are gone. | replaces .card in src/app/globals.css |
| Table | Layout | Dashboard tables: no frame, muted column heads, a hairline between rows, actions as text links. | src/app/dashboard/page.tsx (#5), dashboard/spends (#9) |
| EmptyState | Layout | Empty and error pages are a title, a sentence and one button, anchored to the bottom of the screen. No illustration. | src/app/o/[slug]/not-found.tsx (#5), src/components/pass/MyPasses.tsx (#3), error.tsx |
| WhoSeesWhat | Layout | The privacy model as a plain table: who, what they see, what they do not. | src/app/page.tsx (#5), README “Zcash Integration” (#12) |

### Logo

The logo is the word “ZPass” set in Golos Text 600. There is no symbol.

**Anatomy.** “ZPass”, capital Z and P, Golos Text 600, tracking −0.03em, colour `text`. Nothing else: no symbol, no gold, no ticket shape. The old ticket-stub mark is retired.

**Sizes.** Header 17/24. Large 44/48 (login is not using it any more; keep it for the video end card and README). Favicon: a `action` square (radius 22%) with a `action-ink` “Z”, 16 and 32 px.

**Network label.** `testnet` in `t-caption` mono, `text-muted`, `space-3` to the right of the wordmark, lower case, no box. It stays on every page until mainnet.

**Do not** add a symbol, recolour the wordmark, set it in another face, or write “Zpass”/“ZPASS”.

**Assets.** None: the logo is live text in the page font. The version 1 SVGs (ticket-stub mark and lockups) are retired and no longer listed.

**Maps to.** src/components/shell/Header.tsx (#5), src/app/favicon.ico.

### PassNumber

A pass is identified by its number: 16 hex characters in four groups, the first three quiet and the last one loud. It replaces the ornament.

**Why.** The number is the only public identity of a pass. The checker, the donor and the organizer need to say “same pass” at a glance; people compare the last four characters, the way they do with a card number. That is typography, so no picture is needed: the 7×7 ornament and the cover band are removed from the product.

**Anatomy.** JetBrains Mono, groups of four separated by a space, lower-case hex. Groups 1–3 in `text-muted` weight 400; group 4 in `text` weight 500. On signal grounds: groups 1–3 at 72% white, group 4 white.

**Sizes.** `t-pass` 22/28 on the pass block, the guest's phone and /course; 32/40 on the door tablet; `t-code` 13/20 everywhere else. Never truncate: all 19 characters fit 390 px at 22 px.

**“Yours” marker.** An 8 px `accent` square (radius 2) followed by words in `accent-text`, `t-label`: “Ваш пропуск”, “Ваш платёж”. It appears only where this browser holds the key. It is the single use of gold in the product: do not use `accent` for anything else.

**Accessibility.** Read as text; no `aria-label` needed. The marker is decorative (`aria-hidden`); the words carry the meaning.

**Maps to.** new: src/components/shell/PassNumber.tsx (core/#5); used by #2 #3 #4 #6 #8. Delete the planned ornament.

### Icons

Ten stroke icons. Everything else is a word.

**Set.** check, x (door results, checkbox, menu selection); chevron-right (a row that navigates), chevron-down (select); arrow, back; external, copy, share, download (only where a label would not fit).

**Style.** 24 px grid, drawn at 20 px (16 px small, 96 px on door results), stroke 1.5 (2 at 96 px), round caps and joins, no fill, `currentColor`.

**Rules.** No icon in buttons, status words, section titles, meta rows, notes or the header: the previous system put an icon on each of these. An icon never stands in for a label. No emoji, no pictograms for “privacy” or “security”.

**Maps to.** inline SVG (10 paths, see ui helper); do not add lucide-react for this.

### Button

Three kinds: primary (filled, one per screen), default (tonal) and text (underlined). None has an outline.

**Kinds.**
- **Primary**: fill `action`, label `action-ink`. One per screen, and it is the next step of the flow. If two things compete, the second is default or text.
- **Default**: fill `surface`, label `text`. Secondary actions.
- **Text**: no fill, underlined (1 px, offset 3 px), weight 500. Tertiary actions and anything inside a table row.

**Sizes.** lg: min-height `control-lg` 52, padding 14/24, 16/24 600 (the primary on phones, full width). md: `control-md` 44, padding 10/16, 15/22 600. sm: `control-sm` 36, 13/18 500, desktop tables only. Radius `radius-md`. No icons inside buttons.

**States.** Hover/pressed: primary → `action-hover`, default → `surface-strong`. Focus: 2 px `text` outline, offset 2 px. Disabled: fill `surface`, label `text-muted` at 60%; say why next to it. Loading: keep the width, swap the label for “…” and a 16 px spinner.

**Labels.** A verb and its object: “Купить билет”, “Открыть в кошельке”, “Скопировать ссылку”. Labels wrap on two lines rather than truncate (Kazakh is about 20% longer).

**Do not** use outlined or ghost buttons, gold fills, gradients or shadows.

**Maps to.** src/app/globals.css (.btn-primary, .btn-secondary → these), all tickets.

### LanguageSwitcher

Three codes as plain text: EN RU KZ. The current one is in text colour, the others muted.

**Desktop.** `EN RU KZ` in `t-label`, gap `space-3`; selected `text`, others `text-muted`. No pill, no outline, no globe.

**Phone.** Only the current code; tapping opens a menu (`bg`, `radius-lg`, `shadow-overlay`: the one place a shadow is allowed, because it floats) with full language names and a check on the current one. Tap target 44 px.

**Behaviour.** Switching keeps the path and query. The code for Kazakh is shown as KZ; the locale is `kk`.

**Maps to.** src/components/shell/LanguageSwitcher.tsx (#5).

### Field

A field is a label, a value on an underline, and one line of help. No box.

**Anatomy.** Label `t-label` in `text-muted` above; value `t-body-lg` 17/26 on a 1 px `line-strong` underline (the only control boundary in the system, 3:1 on `bg` and `surface`); hint `t-body-sm` `text-muted` below. Min-height `control-md`. No fill, no side or top borders, no radius, no leading icons.

**States.** Focus: underline 2 px `text` (no glow, no ring). Error: underline 2 px `danger`, and the hint is replaced by a `danger` sentence that says what to do. Disabled: dashed underline, `text-muted` value. Mono variant for addresses, keys and links (15/26).

**Textarea.** Same underline, min-height 88, grows with content. The UFVK variant is mono 13/22 and breaks anywhere.

**Select.** Same underline with a chevron-down at the right; native `<select>` on phones.

**Layout.** Fields stack with `space-8` between them; pairs sit on a two-column grid with a `space-6` gutter. Forms take 7 of 12 columns on desktop.

**Accessibility.** `<label>` wraps the control; errors use `aria-describedby` and `aria-invalid`.

**Maps to.** dashboard forms: #6 #7 #8 #9 #10; /p restore field (#3).

### AmountInput

The tenge amount is typed big; the ZEC equivalent sits at the right in mono.

**Anatomy.** One underline (`line-strong`). Left: the number and “₸” in Golos Text 600 32/36 (the ₸ in `text-muted`). Right, on the baseline: `≈ 0.00950917 ZEC` in `t-code`, `text-muted`. Tenge is never set in mono: JetBrains Mono has no ₸.

**Presets.** Up to three chips under the field: `surface` fill, `radius-md`, 36 px; the selected one takes `action`/`action-ink`. Rectangles, not pills.

**Behaviour.** `inputmode="numeric"`, thin-space thousands, the ZEC value updates as you type. Below 100 ₸ show the error “Минимум 100 ₸”.

**Maps to.** src/components/slots/FundraiserDonate.tsx (#8), dashboard/new/* price fields.

### Choice

Checkbox and tabs. The checkbox is the only outlined shape in the system.

**Checkbox.** 20 px, `radius-sm`, 1.5 px `line-strong` inset edge; checked: `action` fill with an `action-ink` check. Label `t-body`, the whole row is the tap target (44 px).

**Tabs.** Words in `t-body` 500, gap `space-6`; selected `text` with a 2 px underline, others `text-muted`. Used for a small exclusive choice (course content type). No segmented-control box.

**Maps to.** dashboard/new/course (#7), /pay paid state (#2).

### Status

A status is a 6 px dot and a word. It replaces every badge and pill.

**Anatomy.** Dot 6 px + word, `t-label` 13/18 500, both in the status colour. No background, no outline, no icon, sentence case.

**Colours.** Awaiting, locked, expired: `text-muted`. Seen/confirming: `text`, the dot pulses (opacity 1 → 0.25, 1.2 s; static under reduced motion). Paid, verified, open, published: `success`. Underpaid, not verified: `warning`. Sold out, denied: `danger`.

**Not a status.** The offer type (“Событие”, “Курс”, “Сбор”) and `testnet` are plain muted words without a dot.

**Do not** bring back pills. If something needs more weight than a dot and a word, it is a page title (see PaymentStepper).

**Maps to.** src/components/pass/StatusBadge.tsx (#3), offer header (#5), dashboard (#5).

### PaymentStepper

On /pay the status is the page title. Under it, three segments and three words show the path.

**Anatomy.** Title `t-display-md` with `role="status"`: “Ждём платёж” → “Платёж виден” → “Оплачено” (or “Недоплата”, “Цена устарела”). One muted sentence under it. Then a three-column grid, gap `space-1`: each column is a 2 px line with a `t-caption` 500 word under it.

**States.** Upcoming: line `surface-strong`, word `text-muted`. Done: line and word `text`. Current: line `text`, pulsing (opacity, 1.2 s; static under reduced motion). Paid: last segment `success`. Underpaid: last segment `warning` and the word becomes “Недоплата”. Expired: nothing lit.

**Why.** The old stepper had numbered circles, checks, a spinner box and a coloured status bar saying the same thing three times. The title change is what the video camera sees.

**Wizard variant.** The same three segments, without the pulse, mark the organizer steps: Ключ просмотра → Синхронизация → Адрес.

**Maps to.** src/components/pay/PayScreen.tsx (#2).

### Note

A note is a sentence, not a box. It replaces callouts.

**Note.** `t-body-sm` in `text-muted`, max 44em, placed directly under the thing it explains. Up to two sentences. No icon, no background, no border, no “Info”/“Обратите внимание” label.

**Alert.** One sentence in `warning`, `t-body` 500, with a text link for the fix. Use it once per screen at most, above the content it concerns.

**State in a heading.** When the state is the main news of a block, colour the heading (`success` / `warning`) instead of adding a box around it.

**Do not** use tinted boxes, side stripes or icon-plus-text callouts.

**Maps to.** all tickets.

### Toast

A short confirmation at the bottom of the screen. The only shadowed element besides the language menu.

**Anatomy.** `action` ground, `action-ink` text, `t-body` 500, padding 12/16, `radius-md`, `shadow-overlay`, max-width 342. Optional action: underlined 600 text. No icon, no colour coding: the words say what happened.

**Placement.** Bottom centre, 16 px above the safe area (above the buy bar when present), `z-toast`. 4 s; errors stay until dismissed or resolved. One at a time. `role="status"`, errors `role="alert"`. Appear: opacity + 8 px rise, `dur-base`; under reduced motion, opacity only.

**Maps to.** src/components/pass/BackupLinkBox.tsx (#3), src/components/pay/PayScreen.tsx (#2).

### PriceBlock

The price in tenge, big, with the ZEC equivalent under it in mono. In a sticky bar on phones, in the right column on desktop.

**Anatomy.** Tenge: Golos Text 600, 24/30 in the bar, 44/48 in the desktop column. Under it `≈ 0.01584862 ZEC` in mono 12/16 (13/20 on desktop), `text-muted`.

**Buy bar.** Sticky at the bottom of offer pages on phones: `bg` ground, a 1 px `line` on top (it floats over content, so the hairline is needed), padding 12/24/16, price left, the primary button right. Nothing else in the bar: the rate and the privacy sentence live in one note at the end of the page.

**Sold out.** The button becomes default, disabled, “Мест нет”; the price stays.

**Maps to.** src/components/slots/BuyButton.tsx (#5), src/components/pay/PayScreen.tsx (#2).

### QrPayment

The amount to send, the QR and how long the price holds. On a light page the QR has no plate; on a dark page it sits on a white one.

**Anatomy, top to bottom.** “Отправьте ровно” (`t-label`, muted) · amount `t-amount-xl` mono 28/36 with the unit · QR 232 px (280 on desktop) · “Цена держится ещё 18:42” (`t-body-sm`, time in mono `text`). Gap `space-4`. Left-aligned with the rest of the page, not centred in a card.

**QR.** ZIP-321 URI, error correction M, modules `qr-ink`. Light theme: drawn straight on `bg` (quiet zone = page margin). Dark theme: on a `qr-plate` white block, padding `space-4`, `radius-lg`. No logo in the middle.

**Actions** follow the block: primary “Открыть в кошельке” (lg, full width), then text “Скопировать запрос на оплату”.

**After the timer.** The title becomes “Цена устарела”, the primary becomes “Получить новую цену”, the amount turns `text-muted` and the QR shrinks to 160 with a text link “Всё равно оплатить старую сумму”.

**Seen.** The QR is removed; a ghost pass block takes its place.

**Maps to.** src/components/pay/PayScreen.tsx (#2).

### PassCard

The pass is the one tonal block on a page: what it opens, and its number. No ticket shape.

**Anatomy.** A `surface` block, `radius-lg`, padding `space-6`. Top group: offer type (`t-label`, muted) · title `t-title-lg` · date and place in `text-muted`. Then `space-8` of air. Bottom group: the “yours” marker with “Ваш пропуск” · the number in `t-pass` (see PassNumber) · the status (see Status).

**Removed.** Navy ground, tear line, side notches, ornament, type icon, pill badge, shadow. The pass is recognised by its number and by being the only tonal block on the screen.

**Rules.** One per screen. Nothing tonal inside it and it never sits inside another block. Same component on /pay (paid), /p, the landing and the video title card.

**Ghost.** Number replaced by dots in `line-strong`, no marker, no status: “payment seen, pass not issued yet”.

**Maps to.** src/components/pass/PassView.tsx (#3); reused by /pay paid (#2) and landing (#5).

### PassRow

A row in “My passes”: title, type and number, status at the right.

**Anatomy.** Padding 14/0; a 1 px `line` between rows (not above the first, not below the last). Left: title `t-title-sm` (wraps), then type and number on one line. Right, on the title baseline: status. The whole row is a link; no chevron, no thumbnail.

**Maps to.** src/components/pass/MyPasses.tsx (#3).

### BackupLinkBox

The backup link section: a heading, one sentence, the masked link and one button. Not a coloured box.

**Anatomy.** Heading `t-title-md` “Сохраните ссылку-бэкап” · sentence · the link on a `line-strong` underline (`t-code`, key masked, “Показать” as a text button) · “Скопировать ссылку” (lg, grows) with “Поделиться” as text beside it · a note: “У кого ссылка, тот и пройдёт. Храните её как бумажный билет.”

**On /pay (paid)** the copy button is the screen's primary. Under the section: checkbox “Я сохранил ссылку”; “Открыть пропуск” is a default button, disabled until the box is ticked or the link was copied.

**On /p** the heading is “Ссылка-бэкап” and the copy button is default.

**Do not** tint it gold or put a key icon on it. It is important because it is the only primary on the screen.

**Maps to.** src/components/pass/BackupLinkBox.tsx (#3), shown by #2 on paid.

### ChallengeResult

What the guest sees on their phone after scanning the door code: full green, full red, or a plain page with what to do.

**Accepted / denied.** The whole screen is `signal-admit` or `signal-deny` with `signal-ink` text, mirroring the tablet. Content is anchored to the bottom (the thumb zone): a 96 px check or cross (stroke 2), the word at 56/56 600 (“Проходите” / “Не принято”), one sentence, the event and the pass number. Denied adds the reason in `t-title-md`, the fix, and a white “Мои пропуска” button.

**Not a refusal.** “Код устарел”, “Пропуск ещё не оплачен”, “В этом браузере нет пропуска”: a normal page on `bg`, title `t-display-md` (in `warning` for not-paid), a sentence, the pass line and at most one primary. No colour field: nothing was denied.

**Signing.** Title “Подписываем…”, a 16 px spinner, “Ключ не покидает этот браузер.” It is on screen for under a second.

**Reasons** (copy deck, ctx Challenge): already_used, wrong_event, bad_signature → red; not_paid, expired, no pass → plain.

**Maps to.** src/components/challenge/ChallengeResponder.tsx, src/app/c/[challengeId]/page.tsx (#4).

### CheckerSignal

The door tablet after a scan: one word on a full-screen green or red field, readable from across the room.

**Anatomy (1024×768).** Ground `signal-admit` / `signal-deny`, padding `space-16`, everything `signal-ink`, left-aligned. Top row: a 96 px check or cross (stroke 2) and the counter “Вошло 24 из 60” (`t-title-lg`). Bottom group: the word in `t-signal` 112/104 (“Вход разрешён” / “Вход запрещён”); on deny the reason in `t-display-md`; then the pass number at 32/40 mono with the last group at full white; then a 4 px progress line to the next code and “Нажмите, чтобы продолжить”.

**Why full-bleed.** Here colour is the function: the checker reads it from two metres without reading a word. The word and the check/cross make it work without colour vision.

**Removed.** Icon circles, hatch bands, the ornament, the meta strip.

**Behaviour.** Flips in `dur-signal` 160 ms (no animation under reduced motion), stays 3 s or until tapped, then returns to the code. `z-signal`. Same colours in both themes. Optional short sound: one for admit, another for deny.

**Maps to.** src/app/check/** (#6).

### Countdown

When the next door code arrives: a sentence and a 2 px line. It replaces the ring.

**Anatomy.** “Новый код через 32 с” in `t-title-sm`, and under it a 2 px line: `surface-strong` track, `text` value shrinking from right to left over 45 s. `role="timer"`; announce only the code change, not every second. Under reduced motion the line updates once a second without easing.

**Idle screen.** QR 420 px (error correction Q) straight on `bg` in light, on a white plate in dark; to its right the instruction in `t-display-lg`, the countdown, and the last three checks as rows: time (mono) · pass number · “вошёл” / reason.

**Maps to.** src/app/check/** (#6).

### FundTotals

Raised is the number. Spent and remaining are two plain lines under a 4 px bar.

**Anatomy.** Label “Собрано” (`t-label`, muted) · the amount in mono 44/48 with a muted “ZEC” · “≈ 581 155 ₸ · 23 поступления” (`t-caption`). A 4 px bar: `text` for the spent share on a `surface-strong` track, square ends. Then two rows, label left and amount right: “Потрачено”, “Остаток”, each with the ₸ equivalent in `t-body-sm` muted. One note about where totals come from.

**Removed.** Three stat cards, colour swatches, the two-tone gold bar.

**Maps to.** src/components/slots/FundraiserSlot.tsx (#8), src/components/slots/SpendingSlot.tsx (#9).

### DonationRow

A row in the public feed: pass number, amount, day. Your own row carries the gold marker.

**Anatomy.** Padding 14/0, 1 px `line` between rows. Left: pass number (`t-code`). Right: amount in `t-amount`, under it “≈ 3 000 ₸ · сегодня” in `t-caption` muted.

**Your row.** Under the number: the 8 px `accent` square and “Ваш платёж” in `accent-text` `t-label`. No tint, no side bar, no check. The marker is found client-side by matching the local key; say so once under the list: “Какая строка ваша, видно только в этом браузере.”

**Loading.** Three rows of `surface` skeleton lines. Empty: “Пока нет поступлений.”

**Maps to.** src/components/slots/FundraiserSlot.tsx (#8).

### SpendRow

A row in the spending report: what it was for, block and transaction, amount.

**Anatomy.** Left: the organizer's description (`t-body`), under it “блок 3 412 880 · 9c41…e07a” in `t-code` muted (the txid is a link). Right: the amount with a minus in `t-amount`, ₸ equivalent under it.

**No description.** The words “Без описания” in `warning`. It is shown, not hidden: that is the point of the report.

**In the dashboard** the same data is a table row with a fundraiser select and a description field on underlines; the row being edited shows a primary sm “Сохранить”, saved rows show the status “Опубликовано”.

**Maps to.** src/components/slots/SpendingSlot.tsx, src/app/dashboard/spends/** (#9).

### Header

Wordmark, the network label, one or two links and the language. No border under it.

**Phone.** Height 56, gutter `space-6`: wordmark · `testnet` · (right) “Пропуска” · language code. All text; no icons, no avatar, no bottom border.

**Desktop.** Height 72, content width `container`: wordmark · `testnet` · (right) “Мои пропуска”, “Организаторам” (or the organizer name when signed in), EN RU KZ. Links are `t-label`, not underlined.

**Minimal variant** for /c and /login: wordmark, `testnet`, language. On signal screens the header is just the wordmark and the language code in white.

**Footer.** One line of `t-body-sm` muted: “Только тестнет” · Организаторам · Кто что видит · GitHub.

**Maps to.** src/components/shell/Header.tsx, Footer.tsx (#5).

### OfferHeader

The top of an offer page: type, title, organizer, then facts as a two-column list. No cover image.

**Anatomy.** Type word (`t-label`, muted) · title `t-display-md` on phones (`t-title-lg` when longer than about 40 characters, `t-display-lg` on desktop) · organizer name with the status “Адрес подтверждён” (omit the status when not verified; never show a negative badge to buyers).

**Facts.** A definition list: muted label column (Когда, Где, Места), value column. No icons. “Осталось 37 из 60”; when full, “Все 60 заняты” in `danger`.

**Removed.** The ornament cover band, the outlined type badge, the blue verified pill, the icon column.

**Desktop.** Content in columns 1–7; price and the buy button in columns 9–12, aligned to the title's top.

**Maps to.** src/app/o/[slug]/page.tsx (#5), slots: EventSlot (#6), CourseSlot (#7), FundraiserSlot (#8).

### Surface

There are two surfaces: the page, and one tonal block. Cards are gone.

**Page.** Sections are separated by space (`space-8` on phones, `space-12` on desktop) and a heading. No card around a section.

**Tonal block.** `surface`, `radius-lg`, padding `space-6`, no border, no shadow. Used for: the pass, the buyer preview in dashboard forms, the file drop area. At most one or two per screen, never nested, never in a grid of equal cards.

**Well.** `surface`, `radius-md`, padding `space-4`, mono: code samples only.

**Hairline.** 1 px `line`, only between rows of a list or table and on top of the sticky buy bar. Not around things.

**Shadow.** `shadow-overlay` for the toast and the language menu. Nothing else is elevated.

**Maps to.** replaces .card in src/app/globals.css.

### Table

Dashboard tables: no frame, muted column heads, a hairline between rows, actions as text links.

**Anatomy.** Column heads `t-label` muted, no background. Cells `t-body`, padding 14/24/14/0, a 1 px `line` above each row. Numbers right-aligned in mono. First and last columns align with the page grid (no side padding). No outer border, no zebra, no tinted rows: a row that needs attention says so with its status.

**Actions.** Text links at the right of the row (“Проверка на входе”, “Ссылка”). At most one primary sm button in a table, on the row being edited.

**Phones.** Below `bp-lg` a table becomes a list: title, a muted meta line, the action as a link.

**Maps to.** src/app/dashboard/page.tsx (#5), dashboard/spends (#9).

### EmptyState

Empty and error pages are a title, a sentence and one button, anchored to the bottom of the screen. No illustration.

**Anatomy.** Optional code in mono muted (404, 500) · title `t-display-md` · one sentence in `text-muted` that says what to do · one primary and at most one text button. Left-aligned. On full-height pages the group sits at the bottom, where the thumb is; the top stays empty.

**Copy.** Say what is true and what is safe: “Пропуск и платёж в безопасности. Попробуйте через минуту.” No “Упс”, no apology paragraphs.

**Removed.** Ghost ornament, big icons, centred layout.

**Maps to.** src/app/o/[slug]/not-found.tsx (#5), src/components/pass/MyPasses.tsx (#3), error.tsx.

### WhoSeesWhat

The privacy model as a plain table: who, what they see, what they do not.

**Anatomy.** Three columns: role (`t-body` 600) · “Видит” (`text`) · “Не видит” (`text-muted`); muted column heads; a 1 px `line` above each row. Six rows: buyer, organizer, service, checker, everyone else, blockchain.

**Phone.** Each row stacks: the role, then “Видит: …” and “Не видит: …” with the labels in `t-label` muted.

**Removed.** Role icons, eye / crossed-eye icons, the card around the table.

**Use.** Landing, the last frame of the video, the README. The text is the same everywhere: copy deck, ctx shared.

**Maps to.** src/app/page.tsx (#5), README “Zcash Integration” (#12).

## Screens

Heights are content heights at the given width; phone screens are 390 wide. Links open the artboard on the canvas.

### Покупатель

| Artboard | Size | Route | Ticket |
|---|---|---|---|
| [Лендинг · телефон · RU](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Main) | 390×2657 | `/` | #5 shell |
| [Лендинг · телефон · KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Mobile-KZ) | 390×2657 | `/` | #5 shell |
| [Лендинг · десктоп · RU](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Desktop) | 1280×1776 | `/` | #5 shell |
| [Landing · desktop · EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Desktop-EN) | 1280×1864 | `/` | #5 shell |
| [Событие · RU](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event) | 390×844 | `/o/[slug]` | #5 shell + #6 events |
| [Событие · KZ (длинные строки)](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-KZ) | 390×851 | `/o/[slug]` | #6 events |
| [Event · EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-EN) | 390×844 | `/o/[slug]` | #6 events |
| [Событие · мест нет](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-SoldOut) | 390×844 | `/o/[slug]` | #6 events |
| [Курс · RU](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Course) | 390×844 | `/o/[slug]` | #7 courses |
| [Событие · десктоп](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-Desktop) | 1280×900 | `/o/[slug]` | #5 shell + #6 events |
| [Оплата · ждём платёж](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting) | 390×844 | `/pay/[orderId]` | #2 buy flow |
| [Оплата · платёж виден](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Seen) | 390×844 | `/pay/[orderId]` | #2 buy flow |
| [Оплата · оплачено + ссылка-бэкап](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Paid) | 390×974 | `/pay/[orderId]` | #2 buy flow + #3 pass |
| [Оплата · недоплата](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Underpaid) | 390×844 | `/pay/[orderId]` | #2 buy flow |
| [Оплата · котировка истекла](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Expired) | 390×844 | `/pay/[orderId]` | #2 buy flow |
| [Оплата · оплачено · KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Paid-KZ) | 390×1004 | `/pay/[orderId]` | #2 buy flow |
| [Pay · awaiting · EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting-EN) | 390×878 | `/pay/[orderId]` | #2 buy flow |
| [Оплата · десктоп](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting-Desktop) | 1280×800 | `/pay/[orderId]` | #2 buy flow |
| [Мой пропуск](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pass) | 390×1028 | `/p/[orderId]` | #3 pass wallet |
| [Пропуска нет в этом браузере](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pass-Missing) | 390×844 | `/p/[orderId]` | #3 pass wallet |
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
| [Сбор · ваш платёж подсвечен](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund) | 390×1673 | `/o/[slug]` | #8 fundraisers + #9 spending |
| [Сбор · другой браузер](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-Other-Browser) | 390×1554 | `/o/[slug]` | #8 fundraisers |
| [Fundraiser · EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-EN) | 390×1625 | `/o/[slug]` | #8 fundraisers |
| [Сбор · KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-KZ) | 390×1695 | `/o/[slug]` | #8 fundraisers |
| [Сбор · десктоп](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-Desktop) | 1280×1094 | `/o/[slug]` | #8 fundraisers + #9 spending |

### Организатор

| Artboard | Size | Route | Ticket |
|---|---|---|---|
| [Вход организатора](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Login) | 1280×800 | `/login` | #10 onboarding |
| [Кошелёк · UFVK](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Wallet) | 1280×895 | `/dashboard/wallet` | #10 onboarding |
| [Кошелёк · синхронизация и привязка](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Wallet-States) | 1280×700 | `/dashboard/wallet` | #10 onboarding |
| [Кабинет · десктоп](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Dashboard) | 1280×1077 | `/dashboard` | #5 shell |
| [Dashboard · EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Dashboard-EN) | 1280×1074 | `/dashboard` | #5 shell |
| [Кабинет · телефон](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Dashboard-Mobile) | 390×844 | `/dashboard` | #5 shell |
| [Новое событие](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-New-Event) | 1280×1122 | `/dashboard/new/event` | #6 events |
| [Новый курс](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-New-Course) | 1280×1171 | `/dashboard/new/course` | #7 courses |
| [Новый сбор](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-New-Fundraiser) | 1280×860 | `/dashboard/new/fundraiser` | #8 fundraisers |
| [Отчёт о тратах](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Spends) | 1280×800 | `/dashboard/spends` | #9 spending |

### Состояния и темы

| Artboard | Size | Route | Ticket |
|---|---|---|---|
| [Предложение не найдено](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Sys-Offer-404) | 390×844 | `/o/[slug]/not-found` | #5 shell |
| [Заказ не найден](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Sys-Order-404) | 390×844 | `/pay/[orderId]` | #2 buy flow |
| [Ошибка сервера](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Sys-Error) | 390×844 | `error.tsx` | #5 shell |
| [Тосты и выбор языка](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Sys-Toasts) | 390×640 |  | #5 shell |
| [Оплата · тёмная](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Pay-Awaiting) | 390×869 |  | #2 buy flow |
| [Оплачено · тёмная](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Pay-Paid) | 390×974 |  | #2 buy flow |
| [Сбор · тёмная](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Fund) | 390×1673 |  | #8 fundraisers |
| [Контролёр · тёмная](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Check-Idle) | 1024×768 |  | #6 events |
| [Кабинет · тёмная](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Dark-Dashboard) | 1280×1077 |  | #5 shell |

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
import { Golos_Text, JetBrains_Mono } from "next/font/google";
const golos = Golos_Text({ subsets: ["latin", "cyrillic", "cyrillic-ext"], weight: ["400", "500", "600"], variable: "--font-golos" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-jetbrains" });
// <html className={`${golos.variable} ${jetbrains.variable}`}>
```

`cyrillic-ext` carries the Kazakh letters. Replace the Geist imports. Geologica is no longer used.

### 2. Tokens (`src/app/globals.css`, core)

Replace the current `:root` / `@theme` blocks with this. The legacy aliases keep `bg-background`, `text-foreground`, `text-muted`, `text-accent-strong` working, so tickets can migrate one at a time.

```css
@import "tailwindcss";

/* 1. Role values per theme. Light first; dark by system setting or data-theme. */
:root {
  --bg: #FCFCFA;
  --surface: #F2F2EE;
  --surface-strong: #E7E7E1;
  --line: #E2E2DC;
  --line-strong: #85857E;
  --text: #151514;
  --text-muted: #5E5E58;
  --action: #151514;
  --action-hover: #33332F;
  --action-ink: #FCFCFA;
  --accent: #F4B728;
  --accent-text: #7A5600;
  --success: #17663F;
  --warning: #8C4A00;
  --danger: #B3261E;
  --qr-plate: #FFFFFF;
  --qr-ink: #151514;
  --signal-admit: #12693C;
  --signal-deny: #B3261E;
  --signal-ink: #FFFFFF;
  --status-awaiting: var(--text-muted);
  --status-seen: var(--text);
  --status-paid: var(--success);
  --status-underpaid: var(--warning);
  --status-expired: var(--text-muted);
  --shadow-overlay: 0 8px 24px rgba(21,21,20,0.14), 0 1px 3px rgba(21,21,20,0.10);
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #0F0F0E;
    --surface: #1B1B19;
    --surface-strong: #2A2A27;
    --line: #2B2B28;
    --line-strong: #7E7E76;
    --text: #F3F3EF;
    --text-muted: #A6A69E;
    --action: #F3F3EF;
    --action-hover: #FFFFFF;
    --action-ink: #151514;
    --accent: #F4B728;
    --accent-text: #F4B728;
    --success: #62CC97;
    --warning: #F3A45F;
    --danger: #FF8F85;
    --qr-plate: #FFFFFF;
    --qr-ink: #151514;
    --signal-admit: #12693C;
    --signal-deny: #B3261E;
    --signal-ink: #FFFFFF;
    --status-awaiting: var(--text-muted);
    --status-seen: var(--text);
    --status-paid: var(--success);
    --status-underpaid: var(--warning);
    --status-expired: var(--text-muted);
    --shadow-overlay: 0 8px 24px rgba(0,0,0,0.6), 0 1px 3px rgba(0,0,0,0.5);
    color-scheme: dark;
  }
}
:root[data-theme="dark"] {
  --bg: #0F0F0E;
  --surface: #1B1B19;
  --surface-strong: #2A2A27;
  --line: #2B2B28;
  --line-strong: #7E7E76;
  --text: #F3F3EF;
  --text-muted: #A6A69E;
  --action: #F3F3EF;
  --action-hover: #FFFFFF;
  --action-ink: #151514;
  --accent: #F4B728;
  --accent-text: #F4B728;
  --success: #62CC97;
  --warning: #F3A45F;
  --danger: #FF8F85;
  --qr-plate: #FFFFFF;
  --qr-ink: #151514;
  --signal-admit: #12693C;
  --signal-deny: #B3261E;
  --signal-ink: #FFFFFF;
  --status-awaiting: var(--text-muted);
  --status-seen: var(--text);
  --status-paid: var(--success);
  --status-underpaid: var(--warning);
  --status-expired: var(--text-muted);
  --shadow-overlay: 0 8px 24px rgba(0,0,0,0.6), 0 1px 3px rgba(0,0,0,0.5);
  color-scheme: dark;
}

/* 2. Tailwind v4 theme: utilities like bg-surface, text-text-muted, rounded-md, shadow-overlay. */
@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-surface-strong: var(--surface-strong);
  --color-line: var(--line);
  --color-line-strong: var(--line-strong);
  --color-text: var(--text);
  --color-text-muted: var(--text-muted);
  --color-action: var(--action);
  --color-action-hover: var(--action-hover);
  --color-action-ink: var(--action-ink);
  --color-accent: var(--accent);
  --color-accent-text: var(--accent-text);
  --color-success: var(--success);
  --color-warning: var(--warning);
  --color-danger: var(--danger);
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

  --font-sans: var(--font-golos), system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: var(--font-jetbrains), ui-monospace, "SF Mono", Menlo, monospace;

  --text-display-xl: 4.5rem;
  --text-display-xl--line-height: 4.5rem;
  --text-display-xl--font-weight: 600;
  --text-display-xl--letter-spacing: -0.035em;
  --text-display-lg: 2.75rem;
  --text-display-lg--line-height: 3rem;
  --text-display-lg--font-weight: 600;
  --text-display-lg--letter-spacing: -0.03em;
  --text-display-md: 2rem;
  --text-display-md--line-height: 2.25rem;
  --text-display-md--font-weight: 600;
  --text-display-md--letter-spacing: -0.025em;
  --text-title-lg: 1.5rem;
  --text-title-lg--line-height: 1.875rem;
  --text-title-lg--font-weight: 600;
  --text-title-lg--letter-spacing: -0.02em;
  --text-title-md: 1.1875rem;
  --text-title-md--line-height: 1.625rem;
  --text-title-md--font-weight: 600;
  --text-title-md--letter-spacing: -0.01em;
  --text-title-sm: 1.0625rem;
  --text-title-sm--line-height: 1.5rem;
  --text-title-sm--font-weight: 600;
  --text-title-sm--letter-spacing: -0.005em;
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
  --text-label--font-weight: 500;
  --text-label--letter-spacing: 0;
  --text-caption: 0.75rem;
  --text-caption--line-height: 1rem;
  --text-caption--font-weight: 400;
  --text-caption--letter-spacing: 0;
  --text-amount-xl: 1.75rem;
  --text-amount-xl--line-height: 2.25rem;
  --text-amount-xl--font-weight: 500;
  --text-amount-xl--letter-spacing: -0.03em;
  --text-pass: 1.375rem;
  --text-pass--line-height: 1.75rem;
  --text-pass--font-weight: 500;
  --text-pass--letter-spacing: -0.02em;
  --text-amount: 0.9375rem;
  --text-amount--line-height: 1.375rem;
  --text-amount--font-weight: 400;
  --text-amount--letter-spacing: 0;
  --text-code: 0.8125rem;
  --text-code--line-height: 1.25rem;
  --text-code--font-weight: 400;
  --text-code--letter-spacing: 0;
  --text-signal: 7rem;
  --text-signal--line-height: 6.5rem;
  --text-signal--font-weight: 600;
  --text-signal--letter-spacing: -0.04em;

  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --shadow-overlay: var(--shadow-overlay);

  --breakpoint-md: 48rem;   /* 768 */
  --breakpoint-lg: 64rem;   /* 1024 */

  --ease-out: cubic-bezier(0.2, 0, 0, 1);
}

/* 3. Non-Tailwind scales used by the component CSS. */
:root {
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;
  --space-16: 64px;
  --space-24: 96px;
  --control-sm: 36px;
  --control-md: 44px;
  --control-lg: 52px;
  --container: 1120px;
  --container-narrow: 440px;
  --z-sticky: 100;
  --z-overlay: 300;
  --z-toast: 500;
  --z-signal: 600;
  --dur-fast: 120ms;
  --dur-base: 200ms;
  --dur-signal: 160ms;
}

body { background: var(--bg); color: var(--text); font-family: var(--font-sans); font-variant-numeric: tabular-nums; }
::selection { background: var(--text); color: var(--bg); }
:focus-visible { outline: 2px solid var(--text); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation: none !important; transition: none !important; } }
```

### 3. Component CSS

`components/bundle.css` in this design system is plain CSS on those variables (class prefix `zp-`, type classes `t-*`, about 270 lines). Two ways to use it:

- **Fast (recommended for the demo):** paste it under the block above in `globals.css` and use the classes as in the previews. `.btn-primary` → `.zp-btn.zp-btn--primary`, `.btn-secondary` → `.zp-btn`, `.card` → nothing (delete the wrapper; use `.zp-pass` only for the pass and the buyer preview).
- **Tailwind-native:** rebuild each component with utilities from the theme (`bg-surface rounded-lg p-6`). The component guidelines give exact sizes.

The root element needs class `zp` (put it on `<body>`). The base rules in the bundle are wrapped in `:where()`, so they do not fight Tailwind utilities.

### 4. What to delete

Version 2 is mostly removal. In the app today, and in anything built from version 1:

- every `border` / `ring` / `shadow` utility on containers, cards and buttons;
- pill badges (`rounded-full` with a background): replace with `.zp-st` (dot + word) or a plain muted word;
- icons inside buttons, badges, headings and meta rows;
- the amber square next to the wordmark, the ornament and the cover band (do not build `src/lib/ornament.ts`);
- tinted callout boxes: the text stays, as a `.zp-note` under the thing it explains;
- centred layouts on buyer pages: everything is left-aligned.

### 5. Pass number (`src/components/shell/PassNumber.tsx`, #5)

One component: `<PassNumber value="37661418 5395cd8c" size="lg" own />`. It formats the 8-byte fingerprint from `fingerprint()` in `src/lib/protocol.ts` as four lower-case groups, wraps the last group in `<b>`, and when `own` is set renders the gold mark and the “Ваш пропуск” label before it. Used by #2 #3 #4 #6 #8 and the dashboard.

### 6. Screens → files → tickets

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

- **/o/[slug] (#5 + slots).** Shell renders type, title, organizer and the sticky buy bar; slots render facts (event), contents (course), totals + donate + feed (fundraiser), spends (#9). No cover. On desktop the price and button move to columns 9–12, as plain content, not a card.
- **/pay/[orderId] (#2).** Single 440 px column. Small muted line “offer · price” → the status as `<h1 role="status">` → one sentence → three segments → state body. Poll every 2 s. On `paid` render the pass block + the backup section from #3; “Скопировать ссылку” is the primary; “Открыть пропуск” enables after copy or the checkbox.
- **/p/[orderId] and /my (#3).** Pass block first, then “На входе”, “Ссылка-бэкап”, “Платёж” as plain sections. Missing key → title + restore field.
- **/c/[challengeId] (#4).** Minimal header. “Подписываем…” for ≥ 400 ms, then full-bleed green/red (content anchored to the bottom) or a plain page by reason (table in ChallengeResult).
- **/check/[offerId] (#6).** Landscape first: QR 420 left, instruction + countdown line + last checks right; full-screen signal on result for 3 s. Request a wake lock.
- **/course/[slug] (#7).** Type + status word, title, one sentence, your pass number, one primary “Открыть курс”; unlocked content by kind; one note about the 24-hour session.
- **/login, /dashboard/wallet (#10).** Left-aligned on the grid, no centred card. Wizard = three plain segments. The binding result is a coloured heading (green / amber), not a callout.
- **/dashboard (#5), /dashboard/new/* (#6 #7 #8), /dashboard/spends (#9).** Three figures in a row (no stat cards); frameless tables with text-link actions; forms in columns 1–7 on underlines, buyer preview in columns 9–12 as the one tonal block; tables become lists below `bp-lg`.

### 7. i18n

Strings in the mockups are final copy for EN and RU and a first pass for KZ (needs a native read). The Copy deck section lists them by screen; move them into `messages/{en,ru,kk}/<namespace>.json` of the owning ticket. Keys that already exist keep their names; most values got shorter.

### 8. What is not in the schema

- The event **venue** line reads from the description today; a `venue` field would let the pass block show it reliably.
- “Вход выполнен” on a pass needs the order API to expose `checkedInAt`.
- “Получить новую цену” on an expired quote starts a new order through `startPurchase`.


## Accessibility checklist

Target: WCAG 2.2 AA. Check each item before the video is recorded; the first eight are the ones most likely to break.

### Must pass

- [ ] **Contrast.** Only token pairs from the contrast table are used. Muted text is `text-muted`, never an opacity. Gold is never text on light (`accent-text` is).
- [ ] **Status is not colour alone.** Every status is a word; the dot only repeats it. Admitted/denied differ in the word and in the check/cross. “Yours” is the words “Ваш пропуск” / “Ваш платёж”; the gold mark only repeats them.
- [ ] **Fields are findable without a box.** Every field has a visible label above and a `line-strong` underline (≥ 3:1). Focus thickens the underline to 2 px `text`; error turns it `danger` and adds a sentence.
- [ ] **Touch targets ≥ 44×44 px** on phones, including text buttons (“Показать”, “Копировать”), the language code and list rows. 8 px between adjacent targets.
- [ ] **Focus is visible** on every interactive element: 2 px `text` outline, 2 px offset (white on signal screens), never removed. Focus order follows reading order.
- [ ] **Live regions.** The /pay title is `role="status"`; challenge and checker results are `role="alert"`; toasts are `status`/`alert`. Nothing announces more than once per change. Timers are not live.
- [ ] **Language.** `<html lang>` is `en`, `ru` or `kk` and changes with the switcher. Mixed-language fragments (“shielded ZEC”, “memo”) get `lang="en"`.
- [ ] **Text resize and long strings.** At 200% zoom and in Kazakh nothing is clipped or overlaps: buttons wrap, rows grow, the buy bar stacks. Test `/o`, `/pay` and `/c` at 320 px width.
- [ ] **Reduced motion.** With `prefers-reduced-motion: reduce` nothing pulses or fades; state is still clear from text.

### Structure and semantics

- [ ] One `<h1>` per page (on /pay it is the status); headings do not skip levels. Landmarks: `header`, `main`, `footer`, `nav` with a label.
- [ ] Buttons are `<button>`, links are `<a href>`. “Открыть в кошельке” is a link to the `zcash:` URI. Links are underlined: colour never marks a link.
- [ ] Every input has a visible `<label>`; hints and errors are linked with `aria-describedby`; invalid fields have `aria-invalid`.
- [ ] Pass numbers are plain text and are never truncated.
- [ ] The QR code has a text alternative and both of its functions (open in wallet, copy request) are available as buttons.
- [ ] Tables use `<th scope>`; the who-sees-what table has column headers; on phones its stacked cells keep the “Видит:” / “Не видит:” labels.
- [ ] The payment progress is an ordered list with `aria-current="step"` on the current segment.

### Behaviour

- [ ] Everything works with a keyboard alone, including the language menu (Esc closes, focus returns).
- [ ] Copy actions confirm with a toast and by changing the button label for 2 s.
- [ ] No time limit blocks a task: an expired price still lets the person pay or get a new one; a stale door code explains how to rescan.
- [ ] Errors say what happened and what to do next, in the page language, next to the field or as the page title.
- [ ] The checker screen requests a wake lock and does not rely on sound; vibration and sound are additions.
- [ ] The backup link is masked by default and never appears in the page title or URL bar after import (the fragment is removed).

### Checked in the mockups

- All 20 token pairs in the contrast table meet their requirement in both themes (lowest text pair: 5.81:1, lowest boundary: 3.31:1).
- Kazakh variants exist for the landing, the event offer, the paid state, the fundraiser, a guest refusal and a checker denial; none truncates.
- Golos Text covers ә ғ қ ң ө ұ ү һ і and ₸.


## Demo video storyboard

Three minutes, English voice-over, English interface (the judges read English). Show the language switch once, in scene 3: tap KZ, the offer page re-labels, tap EN again. Every frame is on the [Сторибоард page](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#page-story) of the canvas.

### How it should look on camera

- **Frame:** 1920×1080, 30 fps. Background behind device recordings: `surface` `#F2F2EE`. Captions: Golos Text 600, 36 px, `#151514`, bottom left, one line. No gradients, no drop shadows on the devices.
- **Phone flows** (buy, pass, guest at the door, course, fundraiser): record a real phone or Chrome device mode at 390×844, shown at 70% of frame height. Zoom to 150% on the three money shots: the /pay title changing to “Paid”, the pass number with its gold mark, the “Your donation” row.
- **Desktop flows** (organizer): browser window 1280×800 at 125% zoom, cropped to the content. Never show a real UFVK: use the seeded demo wallet and blur the field anyway.
- **Door:** the checker screen full frame, guest phone as picture-in-picture bottom right at 30% width. The interface is black on white everywhere else, so the green and the red are the only saturated frames in the film: do not add colour around them.
- **Theme:** light. Language: EN. `testnet` visible in every shot.
- **Speed:** real time, except the block wait, sped up 4× with a visible “×4”.

### Scenes

#### 1. The problem and the promise (0:00–0:20)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-1-Problem)

**Voice-over.** Buying a ticket today means handing over your email, phone and card. ZPass sells tickets, courses and fundraisers for shielded ZEC and gives you an anonymous pass instead.

**On screen.**
- Title card, then the landing.
- Hold on the pass block for 2 s: the number is the ticket.

**How to record.** Title card at 1920×1080. Landing in a 1280 px browser window, zoom 125%.

**Artboards.** [Landing-Desktop-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Desktop-EN)

#### 2. Organizer: sign in, verify, create (0:20–0:45)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-2-Organizer)

**Voice-over.** An organizer signs in with Zcash, pastes a viewing key, and gets a verified badge: the profile address belongs to this wallet. Then creates an event priced in tenge.

**On screen.**
- Sign in with Zcash button (1 s).
- Green “Address verified”: zoom in on it.
- Price field: 5 000 ₸ with the ≈ ZEC preview.

**How to record.** Browser window 1280×800, zoom 125%. Blur or crop the UFVK field: never show a real key.

**Artboards.** [Org-Login](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Login), [Org-Wallet-States](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Wallet-States), [Org-New-Event](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-New-Event)

#### 3. Buyer: QR, pay in Zingo, paid (0:45–1:10)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-3-Buy)

**Voice-over.** A buyer taps Buy. No form, no account. They scan the QR with Zingo on testnet. The payment shows up in seconds and confirms in one block. The pass is ready, with a backup link to keep.

**On screen.**
- Buy bar: 5 000 ₸ ≈ 0.01584862 ZEC, one button.
- The headline itself changes: Waiting → Payment seen → Paid. Do not cut this: it is the proof it is live.
- Backup link: hold 2 s.

**How to record.** Phone screen recording (390 pt wide) placed at 70% of frame height, wallet phone beside it. Real time, speed up the block wait 4× with a visible “×4” mark.

**Artboards.** [Offer-Event-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-EN), [Pay-Awaiting-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting-EN), [Pay-Seen](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Seen), [Pay-Paid](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Paid)

#### 4. Door: scan, green; scan again, red (1:10–1:30)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-4-Door)

**Voice-over.** At the door the checker shows a rotating code. The guest scans it and the browser signs a challenge. Green. The checker sees a pass number, nothing about the person. Scan again with the same pass: red, already used.

**On screen.**
- The tablet fills the frame when it flips: the colour must read at thumbnail size.
- The same last four characters (cd8c) on the phone and on the tablet.
- Second scan: the whole screen goes red.

**How to record.** Tablet or laptop at 1024×768 filmed head-on or screen-recorded full frame. Phone picture-in-picture bottom right at 30% width.

**Artboards.** [Check-Idle](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Idle), [C-Success](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Success), [Check-Admitted-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Admitted-EN), [Check-Denied](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Denied)

#### 5. Course unlock and a verifiable donation (1:30–2:05)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-5-Course-Fund)

**Voice-over.** The same pass opens a course: one tap, one signature, the lesson appears. For a fundraiser a donor gives any amount and finds their own row in the public feed. Only their browser can tell which row is theirs.

**On screen.**
- “Locked” → lesson text: a hard cut reads best.
- The gold mark on “Your donation”: zoom to 150%. It is the only colour on the page.
- Open the same page in a second browser: no highlight.

**How to record.** Phone recording. For the second browser use a desktop window side by side.

**Artboards.** [Course-Locked](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Course-Locked), [Course-Page](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Course-Page), [Fund-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-EN), [Fund-Other-Browser](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund-Other-Browser)

#### 6. Spending report (2:05–2:30)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-6-Spends)

**Voice-over.** When the organizer spends from the wallet, the payment appears in the dashboard. They describe it, and donors see where the money went: raised, spent, remaining.

**On screen.**
- Type the description live: “2 used ThinkPad laptops”.
- Cut to the public page: Raised, then Spent and Remaining.

**How to record.** Browser window 1280×800 for the dashboard, then the phone for the public page.

**Artboards.** [Org-Spends](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Spends), [Fund](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund)

#### 7. Who sees what, limits, link (2:30–3:00)

[Frame](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Story-7-Privacy)

**Voice-over.** Who sees what: the buyer holds the key. The organizer sees amounts, never names. The service holds a viewing key, so self-host if you do not want to trust us. The checker sees a pass number. This is testnet and unaudited. Try it at zpass.systm.kz.

**On screen.**
- The table, one row highlighted at a time with the voice-over.
- End card: wordmark, URL, “testnet · unaudited”, repository.

**How to record.** Static card at 1920×1080. Keep the URL on screen for the last 4 s.

**Artboards.** [Landing-Desktop-EN](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Landing-Desktop-EN)


## Ten changes to make first

Re-ranked for version 2 by what they do for the three-minute video. Each can ship alone. Most of the work is deleting.

1. **Door result: one word on a full green or red screen.** “Вход разрешён” / “Вход запрещён” at 112 px, left-aligned, a plain check or cross, the pass number with its last four characters in full white, a thin line to the next code. No circles, hatch bands or ornament. In a black-and-white product these are the only coloured frames in the video. Owner: #6 events · `src/app/check/**`. Artboard: [Check-Admitted](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Check-Admitted).
2. **/pay: the status is the page title.** Delete the stepper circles, the status box and the QR card. Title “Ждём платёж” → “Платёж виден” → “Оплачено” (`<h1 role="status">`), three 2 px segments under it, the amount in mono, the QR straight on the page, one ink button. The title changing is the proof the payment is live. Owner: #2 buy flow · `src/components/pay/PayScreen.tsx`. Artboard: [Pay-Awaiting](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Awaiting).
3. **Tokens, fonts and the delete pass.** Paste the new `@theme` block (25 colours, 3 radii, 1 shadow), switch to Golos Text + JetBrains Mono, then remove every border, ring, shadow and pill from existing screens. Legacy aliases keep current classes working, so this lands first and alone and already makes every page look like version 2. Owner: core + #5 · `src/app/globals.css`, `src/app/layout.tsx`. Artboard: [Main](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Main).
4. **The pass block and the pass number.** One tonal block: type, title, date, then `3766 1418 5395 cd8c` with the first three groups muted and the last one ink, an 8 px gold mark and “Ваш пропуск”. No ticket shape, no ornament (do not build `ornament.ts`). Reused on /pay (paid), /p, the landing and the video title card. Owner: #3 pass wallet · `src/components/pass/PassView.tsx`, new `PassNumber.tsx`. Artboard: [Pass](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pass).
5. **Backup link as a plain section with the screen’s one primary.** Heading, one sentence, the masked link on an underline, ink “Скопировать ссылку”, one warning line. No gold box, no key icon. “Открыть пропуск” stays disabled until the link is copied or the box is ticked. Owner: #3 + #2 · `src/components/pass/BackupLinkBox.tsx`. Artboard: [Pay-Paid](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Pay-Paid).
6. **Guest phone at the door.** Full green “Проходите” / full red “Не принято”, content anchored to the bottom, same pass number as the tablet. Not-paid, stale code and no-pass are plain pages with a title and one button, because nothing was denied. Owner: #4 challenges · `src/components/challenge/ChallengeResponder.tsx`. Artboard: [C-Success](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-C-Success).
7. **Offer page: no cover, facts as a list, a two-element buy bar.** Type word, title at 32 px, organizer with a green “Адрес подтверждён”, Когда / Где / Места as a two-column list without icons, and a sticky bar with only the ₸ price and “Купить билет”. Owner: #5 shell + #6/#7 slots · `src/app/o/[slug]/page.tsx`. Artboard: [Offer-Event](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event).
8. **Fundraiser: one big number and the gold “Ваш платёж” mark.** “Собрано 1.8421 ZEC” at 44 px, a 4 px bar, two lines for spent and remaining; feed rows are number · amount · day with hairlines; your row gets the gold mark and two words (no tint). Spends show “Без описания” in amber. Owner: #8 fundraisers + #9 spending · `FundraiserSlot.tsx`, `SpendingSlot.tsx`. Artboard: [Fund](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Fund).
9. **Header and status words.** Wordmark only, `testnet` as a muted lower-case word, “Пропуска”, the language code. No icons, no bottom border. Every badge in the app becomes a 6 px dot and a word. Owner: #5 shell · `src/components/shell/Header.tsx`, `LanguageSwitcher.tsx`, `StatusBadge.tsx`. Artboard: [Offer-Event-KZ](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Offer-Event-KZ).
10. **Organizer: underlined fields, frameless tables, a coloured heading for the binding result.** Left-aligned login (no centred card), fields as label + underline, the wizard as three segments, “Адрес подтверждён” as a green heading, dashboard figures in a row without cards, tables with text-link actions. Owner: #10 onboarding + #5 · `src/app/login/**`, `src/app/dashboard/**`. Artboard: [Org-Wallet-States](https://claude.ai/artifact/BwjiZPFyoRpHh6nPAHgjHJ#artboard-Org-Wallet-States).


## Copy deck (EN / RU / KZ)

Version 2 copy: shorter and plainer than version 1 (see “What changed” for the main rewrites). Final for English and Russian. Kazakh is a careful first pass and needs a read by a native speaker before release. Strings are grouped by the screen where they first appear.

### Landing

| EN | RU | KZ |
|---|---|---|
| Passes | Пропуска | Рұқсаттар |
| A ticket with no name on it | Билет без имени | Аты жазылмаған билет |
| Pay in shielded ZEC and get an anonymous pass: a key in your browser. No email, no account. | Оплатите в shielded ZEC и получите анонимный пропуск: ключ в вашем браузере. Без почты и аккаунта. | Shielded ZEC-пен төлеп, анонимді рұқсат алыңыз: кілт браузеріңізде. Поштасыз, аккаунтсыз. |
| Open the demo | Открыть демо | Демоны ашу |
| Sell with ZPass | Продавать через ZPass | ZPass арқылы сату |
| Zcash Meetup Almaty | Zcash-митап в Алматы | Алматыдағы Zcash митабы |
| 20 Dec, 19:00 · SmArt.Point | 20 декабря, 19:00 · SmArt.Point | 20 желтоқсан, 19:00 · SmArt.Point |
| Your pass | Ваш пропуск | Сіздің рұқсатыңыз |
| Event | Событие | Іс-шара |
| Paid | Оплачен | Төленген |
| How it works | Как это работает | Қалай жұмыс істейді |
| Pay in shielded ZEC | Оплатите в shielded ZEC | Shielded ZEC-пен төлеңіз |
| Scan the QR with a Zcash wallet. The money goes straight to the organizer. | Отсканируйте QR кошельком Zcash. Деньги уходят сразу организатору. | QR-ды Zcash әмиянымен сканерлеңіз. Ақша бірден ұйымдастырушыға түседі. |
| Get a pass | Получите пропуск | Рұқсат алыңыз |
| A key is created in your browser. Only you have it. No sign-up. | Ключ создаётся в вашем браузере. Он есть только у вас. Регистрации нет. | Кілт браузеріңізде жасалады. Ол тек сізде. Тіркелу жоқ. |
| Prove it with a signature | Подтвердите доступ подписью | Қолтаңбамен растаңыз |
| At the door or before a lesson the browser signs a one-time challenge. | На входе или перед уроком браузер подписывает одноразовый вызов. | Кіреберісте немесе сабақ алдында браузер бір реттік сұранысқа қол қояды. |
| What you can sell | Что можно продавать | Не сатуға болады |
| Event tickets | Билеты | Билеттер |
| Limited seats, one entry per pass. | Места ограничены, один вход по пропуску. | Орын шектеулі, бір рұқсат — бір кіру. |
| Courses | Курсы | Курстар |
| A page, a file or a private link opens with the pass. | Страница, файл или закрытая ссылка открываются пропуском. | Бет, файл немесе жабық сілтеме рұқсатпен ашылады. |
| Shielded payments for developers | Shielded-платежи для разработчиков | Әзірлеушілерге арналған shielded төлемдер |
| Fundraisers | Сборы | Жинаулар |
| Any amount. Donors find their own payment; spending is public. | Любая сумма. Донор находит свой платёж, траты публичны. | Кез келген сома. Донор өз төлемін табады, шығыстар ашық. |
| Laptops for the Talgar school coding club | Ноутбуки для школьного кружка программирования в Талгаре | Талғардағы мектеп бағдарламалау үйірмесіне ноутбуктер |
| Demo | Демо | Демо |
| Who sees what | Кто что видит | Кім нені көреді |
| Sees | Видит | Көреді |
| Does not see | Не видит | Көрмейді |
| Buyer | Покупатель | Сатып алушы |
| Their own pass, key and payment | Свой пропуск, ключ и платёж | Өз рұқсатын, кілтін және төлемін |
| Other buyers | Других покупателей | Басқа сатып алушыларды |
| Organizer | Организатор | Ұйымдастырушы |
| Amounts received and pass numbers | Суммы и номера пропусков | Сомалар мен рұқсат нөмірлерін |
| Who paid: no name, email or sender address | Кто платил: ни имени, ни почты, ни адреса отправителя | Кім төлегенін: аты да, поштасы да, жіберуші мекенжайы да жоқ |
| ZPass service | Сервис ZPass | ZPass сервисі |
| The organizer’s incoming and outgoing payments, through a viewing key | Входящие и исходящие платежи организатора, по ключу просмотра | Ұйымдастырушының кіріс-шығыс төлемдерін, қарау кілті арқылы |
| Who the buyer is; the pass private key | Кто покупатель; приватный ключ пропуска | Сатып алушы кім екенін; рұқсаттың жеке кілтін |
| Door checker | Контролёр | Бақылаушы |
| That pass no. … is valid | Что пропуск № … действителен | № … рұқсат жарамды екенін |
| Anything about the person | Ничего о человеке | Адам туралы ештеңе |
| Public | Все остальные | Басқалардың бәрі |
| A fundraiser’s feed: amount, day, pass number; described spends | Ленту сбора: сумма, день, номер пропуска; описанные траты | Жинау таспасын: сома, күн, рұқсат нөмірі; сипатталған шығыстар |
| Donors and spend recipients | Доноров и получателей трат | Донорлар мен шығыс алушыларды |
| Blockchain | Блокчейн | Блокчейн |
| That a shielded transaction happened | Что была shielded-транзакция | Shielded транзакция болғанын |
| Sender, receiver, amount, memo | Отправителя, получателя, сумму, memo | Жіберушіні, алушыны, соманы, memo-ны |
| Limits | Ограничения | Шектеулер |
| Testnet only. The backup link works like a paper ticket: whoever holds it gets in. The service stores the organizer’s viewing key; self-hosting removes that trust. | Только тестнет. Ссылка-бэкап работает как бумажный билет: у кого она, тот и пройдёт. Сервис хранит ключ просмотра организатора; свой сервер снимает этот вопрос. | Тек тестнет. Сақтық сілтеме қағаз билет сияқты: кімде болса, сол кіреді. Сервис ұйымдастырушының қарау кілтін сақтайды; өз серверіңіз бұл мәселені шешеді. |
| Testnet only | Только тестнет | Тек тестнет |
| For organizers | Организаторам | Ұйымдастырушыларға |
| My passes | Мои пропуска | Менің рұқсаттарым |

### Offer

| EN | RU | KZ |
|---|---|---|
| Address verified | Адрес подтверждён | Мекенжай расталды |
| When | Когда | Қашан |
| Sunday, 20 December, 19:00 | Воскресенье, 20 декабря, 19:00 | Жексенбі, 20 желтоқсан, 19:00 |
| Where | Где | Қайда |
| SmArt.Point, 280 Baizakov St, Almaty | SmArt.Point, ул. Байзакова, 280, Алматы | SmArt.Point, Байзақов к-сі, 280, Алматы |
| Seats | Места | Орын |
| 37 of 60 left | Осталось 37 из 60 | 60-тан 37 қалды |
| An evening for people who build on Zcash in Kazakhstan: three short talks, a live shielded payment and tea. | Вечер для тех, кто строит на Zcash в Казахстане: три коротких доклада, живой shielded-платёж и чай. | Қазақстанда Zcash негізінде жасайтындарға арналған кеш: үш қысқа баяндама, тікелей shielded төлем және шай. |
| Testnet wallets: Zingo and Zkool | Кошельки в тестнете: Zingo и Zkool | Тестнеттегі әмияндар: Zingo және Zkool |
| Viewing keys for organizers | Ключи просмотра для организаторов | Ұйымдастырушыларға арналған қарау кілттері |
| Q&A with Zcash KZ | Вопросы и ответы с Zcash KZ | Zcash KZ-мен сұрақ-жауап |
| Paid in shielded ZEC. No account, no email. | Оплата в shielded ZEC. Без аккаунта и почты. | Төлем shielded ZEC-пен. Аккаунтсыз, поштасыз. |
| 1 ZEC ≈ 315 485 ₸. Testnet: the price is indicative. | 1 ZEC ≈ 315 485 ₸. Тестнет: цена условная. | 1 ZEC ≈ 315 485 ₸. Тестнет: баға шартты. |
| Buy a ticket | Купить билет | Билет алу |
| Sold out | Мест нет | Орын жоқ |
| All 60 are taken | Все 60 заняты | 60-тың бәрі бос емес |
| All 60 seats are paid for. Orders already started can still complete. | Все 60 мест оплачены. Уже начатые заказы ещё могут завершиться. | Барлық 60 орын төленді. Басталған тапсырыстар әлі аяқталуы мүмкін. |
| Course | Курс | Курс |
| Format | Формат | Пішім |
| 6 lessons on one page, with code | 6 уроков одной страницей, с кодом | 6 сабақ бір бетте, кодымен |
| Access | Доступ | Қолжетімділік |
| Open it as often as you like | Открывайте сколько угодно раз | Қалағаныңызша ашыңыз |
| From ZIP-321 payment requests to viewing keys and memo formats. For developers who know JavaScript and have never touched Zcash. | От платёжных запросов ZIP-321 до ключей просмотра и форматов memo. Для разработчиков, которые знают JavaScript и ещё не работали с Zcash. | ZIP-321 төлем сұрауларынан қарау кілттері мен memo пішімдеріне дейін. JavaScript білетін, бірақ Zcash-пен жұмыс істемеген әзірлеушілерге. |
| Buy the course | Купить курс | Курсты алу |
| The pass is created in this browser. After payment you get a backup link. | Пропуск создаётся в этом браузере. После оплаты вы получите ссылку-бэкап. | Рұқсат осы браузерде жасалады. Төлемнен кейін сақтық сілтеме аласыз. |

### Pay

| EN | RU | KZ |
|---|---|---|
| This price holds for | Цена держится ещё | Баға сақталады, қалғаны |
| Send exactly | Отправьте ровно | Дәл осы соманы жіберіңіз |
| Open in wallet | Открыть в кошельке | Әмиянда ашу |
| Copy the payment request | Скопировать запрос на оплату | Төлем сұрауын көшіру |
| Leave the memo as it is: it links the payment to your pass. Testnet: TAZ is priced as ZEC for the demo. | Не меняйте memo: по нему платёж находит ваш пропуск. Тестнет: TAZ оценены как ZEC, для демо. | Memo-ны өзгертпеңіз: төлем рұқсатыңызды сол арқылы табады. Тестнет: TAZ демо үшін ZEC ретінде бағаланған. |
| Waiting for your payment | Ждём платёж | Төлемді күтеміз |
| This page updates by itself. | Страница обновится сама. | Бет өзі жаңарады. |
| Payment seen | Платёж виден | Төлем көрінді |
| Waiting for a block, about 30 seconds. Keep this page open. | Ждём блок, около 30 секунд. Не закрывайте страницу. | Блокты күтеміз, шамамен 30 секунд. Бетті жаппаңыз. |
| block | блок | блок |
| Underpaid | Недоплата | Толық төленбеді |
| No pass yet. Send the rest to get it. | Пропуск пока не выдан. Доплатите, чтобы получить его. | Рұқсат әлі берілмеді. Алу үшін қалғанын төлеңіз. |
| The price has expired | Цена устарела | Баға ескірді |
| You can still pay at the current rate. A new price is safer. | Оплатить можно и сейчас, по текущему курсу. Надёжнее получить новую цену. | Қазір де ағымдағы бағаммен төлеуге болады. Жаңа баға алған сенімдірек. |
| Waiting | Ждём платёж | Күтеміз |
| Seen | Платёж виден | Көрінді |
| Payment status | Статус оплаты | Төлем күйі |
| Pass | Пропуск | Рұқсат |
| Your pass appears here after one confirmation. | Пропуск появится здесь после одного подтверждения. | Рұқсат бір растаудан кейін осында пайда болады. |
| Save your backup link | Сохраните ссылку-бэкап | Сақтық сілтемені сақтаңыз |
| The pass exists only in this browser. The link restores it on any device. | Пропуск есть только в этом браузере. Ссылка вернёт его на любом устройстве. | Рұқсат тек осы браузерде бар. Сілтеме оны кез келген құрылғыда қайтарады. |
| Show | Показать | Көрсету |
| Copy the link | Скопировать ссылку | Сілтемені көшіру |
| Share | Поделиться | Бөлісу |
| Whoever has the link can use the pass. Keep it like a paper ticket. | У кого ссылка, тот и пройдёт. Храните её как бумажный билет. | Сілтеме кімде болса, сол кіреді. Оны қағаз билеттей сақтаңыз. |
| I saved the link | Я сохранил ссылку | Сілтемені сақтадым |
| Open my pass | Открыть пропуск | Рұқсатты ашу |
| Price | Цена | Баға |
| Received | Получено | Алынды |
| Missing | Не хватает | Жетіспейді |
| Send the difference to the same address. The pass appears when the total covers the price. | Отправьте разницу на тот же адрес. Пропуск появится, когда сумма покроет цену. | Айырманы сол мекенжайға жіберіңіз. Жалпы сома бағаны жапқанда рұқсат пайда болады. |
| Copy | Копировать | Көшіру |
| Open in wallet: 0.00384862 ZEC | Открыть в кошельке: 0.00384862 ZEC | Әмиянда ашу: 0.00384862 ZEC |
| The testnet demo has no refunds. The organizer sees this order as underpaid. | В демо на тестнете возвратов нет. Организатор видит этот заказ как недоплату. | Тестнеттегі демода қайтару жоқ. Ұйымдастырушы бұл тапсырысты толық төленбеген деп көреді. |
| Get a new price | Получить новую цену | Жаңа баға алу |
| Pay the old amount anyway | Всё равно оплатить старую сумму | Бәрібір ескі соманы төлеу |
| Rate | Курс | Бағам |
| Address | Адрес | Мекенжай |

### Pass

| EN | RU | KZ |
|---|---|---|
| At the door | На входе | Кіреберісте |
| Point your camera at the QR on the checker’s screen and open the link in this browser. There is nothing to show or type. | Наведите камеру на QR у контролёра и откройте ссылку в этом браузере. Показывать и вводить ничего не нужно. | Камераны бақылаушыдағы QR-ға бағыттап, сілтемені осы браузерде ашыңыз. Ештеңе көрсетудің де, терудің де қажеті жоқ. |
| Backup link | Ссылка-бэкап | Сақтық сілтеме |
| Payment | Платёж | Төлем |
| Block | Блок | Блок |
| Transaction | Транзакция | Транзакция |
| All passes in this browser | Все пропуска в этом браузере | Осы браузердегі барлық рұқсаттар |
| This pass is not in this browser | Этого пропуска нет в этом браузере | Бұл рұқсат осы браузерде жоқ |
| A pass lives where it was bought. Paste your backup link to bring it here. | Пропуск живёт там, где его купили. Вставьте ссылку-бэкап, чтобы перенести его сюда. | Рұқсат сатып алынған жерде сақталады. Оны осында көшіру үшін сақтық сілтемені қойыңыз. |
| The part after # never leaves your device. | Часть после # не покидает ваше устройство. | # белгісінен кейінгі бөлік құрылғыңыздан шықпайды. |
| Restore the pass | Восстановить пропуск | Рұқсатты қалпына келтіру |
| The link is incomplete. Paste all of it, including the part after #. | Ссылка неполная. Вставьте её целиком, вместе с частью после #. | Сілтеме толық емес. Оны # белгісінен кейінгі бөлігімен бірге толық қойыңыз. |
| state: error | состояние: ошибка | күй: қате |
| Fundraiser | Сбор | Жинау |
| Donation | Донат | Қайырымдылық |
| Privacy Night Astana | Privacy Night в Астане | Астанадағы Privacy Night |
| Confirming | Подтверждается | Расталуда |
| Passes are stored in this browser only. Clearing site data removes them: keep your backup links. | Пропуска хранятся только в этом браузере. Очистка данных сайта удалит их: сохраните ссылки-бэкапы. | Рұқсаттар тек осы браузерде сақталады. Сайт деректерін тазалау оларды жояды: сақтық сілтемелерді сақтаңыз. |
| Passes you buy or restore in this browser show up here. | Здесь появятся пропуска, купленные или восстановленные в этом браузере. | Осы браузерде сатып алынған немесе қалпына келтірілген рұқсаттар осында пайда болады. |
| I have a backup link | У меня есть ссылка-бэкап | Менде сақтық сілтеме бар |
| No passes here yet | Пропусков пока нет | Әзірге рұқсат жоқ |

### Challenge

| EN | RU | KZ |
|---|---|---|
| Signing… | Подписываем… | Қол қойылуда… |
| The key stays in this browser. | Ключ не покидает этот браузер. | Кілт осы браузерден шықпайды. |
| You’re in | Проходите | Өтіңіз |
| Pass accepted. The checker sees it too. | Пропуск принят. Контролёр тоже это видит. | Рұқсат қабылданды. Бақылаушы да көріп тұр. |
| This pass has already been used. | По этому пропуску уже прошли. | Бұл рұқсатпен бұрын кірген. |
| Entry was today at 19:42. One pass, one entry. | Вход был сегодня в 19:42. Один пропуск — один вход. | Бүгін 19:42-де кірген. Бір рұқсат — бір кіру. |
| This pass is for something else. | Этот пропуск на другое событие. | Бұл рұқсат басқа іс-шараға арналған. |
| Find the right one in “My passes”. | Найдите нужный в «Моих пропусках». | Керегін «Менің рұқсаттарым» бөлімінен табыңыз. |
| The key in this browser does not match the pass. | Ключ в этом браузере не подходит к пропуску. | Осы браузердегі кілт рұқсатқа сәйкес келмейді. |
| Open your backup link to restore the right key. | Откройте ссылку-бэкап, чтобы вернуть верный ключ. | Дұрыс кілтті қайтару үшін сақтық сілтемені ашыңыз. |
| This pass is not paid yet | Пропуск ещё не оплачен | Рұқсат әлі төленбеген |
| Wait for the payment to confirm, about 30 seconds, then scan a new code. | Дождитесь подтверждения платежа, около 30 секунд, и отсканируйте новый код. | Төлем расталғанша күтіңіз, шамамен 30 секунд, содан кейін жаңа кодты сканерлеңіз. |
| This code is stale | Код устарел | Код ескірген |
| Door codes change every 45 seconds. Scan the one on the screen now. | Коды на входе меняются каждые 45 секунд. Отсканируйте тот, что сейчас на экране. | Кіреберістегі кодтар әр 45 секунд сайын өзгереді. Қазір экранда тұрғанын сканерлеңіз. |
| Not accepted | Не принято | Қабылданбады |
| Check the payment | Проверить оплату | Төлемді тексеру |
| No pass in this browser | В этом браузере нет пропуска | Осы браузерде рұқсат жоқ |
| The pass lives where you bought it. The camera may have opened another browser. | Пропуск живёт там, где вы его купили. Камера могла открыть другой браузер. | Рұқсат сатып алған жеріңізде сақталады. Камера басқа браузерді ашқан болуы мүмкін. |
| Open your backup link in this browser. | Откройте ссылку-бэкап в этом браузере. | Сақтық сілтемені осы браузерде ашыңыз. |
| Scan the code on the checker’s screen again. | Отсканируйте код у контролёра ещё раз. | Бақылаушыдағы кодты қайта сканерлеңіз. |
| Paste a backup link | Вставить ссылку-бэкап | Сақтық сілтемені қою |
| Opened inside Telegram or another app? Choose “Open in browser” in its menu and scan again. | Открылось в Telegram или другом приложении? Выберите в меню «Открыть в браузере» и отсканируйте снова. | Telegram немесе басқа қолданбада ашылды ма? Мәзірден «Браузерде ашу» тармағын таңдап, қайта сканерлеңіз. |

### Checker

| EN | RU | KZ |
|---|---|---|
| 23 of 60 inside | Вошло 23 из 60 | 60-тан 23 кірді |
| Point your phone camera here | Наведите камеру телефона | Телефон камерасын бағыттаңыз |
| Open the link in the browser where you bought the pass. This screen turns green or red. | Откройте ссылку в браузере, где покупали пропуск. Этот экран станет зелёным или красным. | Сілтемені рұқсат сатып алған браузерде ашыңыз. Бұл экран жасыл немесе қызыл болады. |
| New code in 32 s | Новый код через 32 с | Жаңа код 32 с кейін |
| Last checks | Последние проверки | Соңғы тексерулер |
| in | вошёл | кірді |
| already used | уже прошли | бұрын кірген |
| Already used at 19:42 | По пропуску уже прошли в 19:42 | Бұл рұқсатпен 19:42-де кірген |
| This pass is for another event | Пропуск на другое событие | Рұқсат басқа іс-шараға арналған |
| 24 of 60 inside | Вошло 24 из 60 | 60-тан 24 кірді |
| Admitted | Вход разрешён | Кіруге рұқсат |
| Next code in 2 s. Tap to continue. | Следующий код через 2 с. Нажмите, чтобы продолжить. | Келесі код 2 с кейін. Жалғастыру үшін басыңыз. |
| Denied | Вход запрещён | Кіруге тыйым |
| Door check | Проверка на входе | Кіреберістегі тексеру |
| New code in 8 s | Новый код через 8 с | Жаңа код 8 с кейін |

### Course

| EN | RU | KZ |
|---|---|---|
| Locked | Закрыто | Жабық |
| The course opens with your pass. The browser signs a one-time challenge; it takes a second. | Курс открывается пропуском. Браузер подпишет одноразовый вызов, это секунда. | Курс рұқсатпен ашылады. Браузер бір реттік сұранысқа қол қояды, бұл бір секунд. |
| Open the course | Открыть курс | Курсты ашу |
| No pass in this browser? | Нет пропуска в этом браузере? | Осы браузерде рұқсат жоқ па? |
| Buy the course · 12 000 ₸ | Купить курс · 12 000 ₸ | Курсты алу · 12 000 ₸ |
| Lesson 1. A payment request is a link | Урок 1. Платёжный запрос — это ссылка | 1-сабақ. Төлем сұрауы — бұл сілтеме |
| ZIP-321 describes a payment as a URI: an address, an amount and an optional memo. Wallets read it from a QR code. | ZIP-321 описывает платёж как URI: адрес, сумма и необязательное memo. Кошельки читают его из QR-кода. | ZIP-321 төлемді URI ретінде сипаттайды: мекенжай, сома және міндетті емес memo. Әмияндар оны QR-кодтан оқиды. |
| What goes into the memo | Что попадает в memo | Memo-ға не жазылады |
| Up to 512 bytes, encrypted for the receiver | До 512 байт, зашифровано для получателя | 512 байтқа дейін, алушы үшін шифрланған |
| ZPass writes ZPASS1:&lt;pubkey&gt; | ZPass записывает ZPASS1:&lt;pubkey&gt; | ZPass ZPASS1:&lt;pubkey&gt; жазады |
| Download the file | Скачать файл | Файлды жүктеу |
| The file is served only while your access is open. | Файл отдаётся, только пока открыт ваш доступ. | Файл тек қолжетімділігіңіз ашық кезде беріледі. |
| Workshop recording | Запись воркшопа | Воркшоп жазбасы |
| Private link · 1 h 48 min | Закрытая ссылка · 1 ч 48 мин | Жабық сілтеме · 1 сағ 48 мин |
| Open the link | Открыть ссылку | Сілтемені ашу |
| Please keep the link to yourself: it is what you paid for. | Пожалуйста, не передавайте ссылку: вы заплатили именно за неё. | Сілтемені басқаларға бермеуіңізді өтінеміз: сіз дәл соған төледіңіз. |
| Open until 20 Dec, 19:42 | Открыто до 20 дек, 19:42 | 20 жел, 19:42 дейін ашық |
| Access stays open for 24 hours on this device. Then sign again: one tap. | Доступ открыт 24 часа на этом устройстве. Потом подпишите снова: одно касание. | Қолжетімділік осы құрылғыда 24 сағат ашық. Содан кейін қайта қол қойыңыз: бір түрту. |

### Fundraiser

| EN | RU | KZ |
|---|---|---|
| Raised | Собрано | Жиналды |
| 23 donations | 23 поступления | 23 түсім |
| Spent 33% of raised | Потрачено 33% собранного | Жиналғанның 33%-ы жұмсалды |
| Spent | Потрачено | Жұмсалды |
| Remaining | Остаток | Қалдығы |
| Totals come from the organizer’s registered wallet. | Итоги считаются по зарегистрированному кошельку организатора. | Қорытынды ұйымдастырушының тіркелген әмияны бойынша есептеледі. |
| Amount in tenge | Сумма в тенге | Теңгедегі сома |
| Donate | Поддержать | Қолдау |
| Donations | Поступления | Түсімдер |
| today | сегодня | бүгін |
| Your donation | Ваш платёж | Сіздің төлеміңіз |
| 19 Dec | 19 дек | 19 жел |
| 18 Dec | 18 дек | 18 жел |
| Only this browser can tell which row is yours: the key is here. | Какая строка ваша, видно только в этом браузере: ключ хранится здесь. | Қай жол сіздікі екенін тек осы браузер көреді: кілт осында. |
| Where the money went | На что потрачено | Неге жұмсалды |
| 2 used ThinkPad laptops | 2 ноутбука ThinkPad б/у | 2 қолданылған ThinkPad ноутбугі |
| Delivery Almaty → Talgar | Доставка Алматы → Талгар | Алматы → Талғар жеткізу |
| No description | Без описания | Сипаттамасыз |
| Recipient addresses are not shown. The report covers the registered wallet only. | Адреса получателей не показываются. Отчёт только по зарегистрированному кошельку. | Алушылардың мекенжайлары көрсетілмейді. Есеп тек тіркелген әмиян бойынша. |

### Organizer

| EN | RU | KZ |
|---|---|---|
| Organizer sign-in | Вход для организатора | Ұйымдастырушының кіруі |
| Sign in with your Zcash profile. We get your profile address. No password, no email. | Войдите через профиль Zcash. Мы получим адрес из профиля. Без пароля и почты. | Zcash профилі арқылы кіріңіз. Біз профильдегі мекенжайды аламыз. Құпиясөзсіз, поштасыз. |
| Sign in with Zcash | Войти через Zcash | Zcash арқылы кіру |
| Opens auth.zcash.me | Откроется auth.zcash.me | auth.zcash.me ашылады |
| Buying a ticket? You do not need to sign in. | Покупаете билет? Вход не нужен. | Билет сатып аласыз ба? Кірудің қажеті жоқ. |
| No zcash.me profile? | Нет профиля zcash.me? | zcash.me профилі жоқ па? |
| Use the private sign-in link from the ZPass team. You confirm your address by hand in the next step. | Используйте приватную ссылку входа от команды ZPass. Адрес вы подтвердите вручную на следующем шаге. | ZPass командасы берген жеке кіру сілтемесін пайдаланыңыз. Мекенжайды келесі қадамда қолмен растайсыз. |
| Private sign-in link | Приватная ссылка входа | Жеке кіру сілтемесі |
| Continue with the link | Продолжить по ссылке | Сілтемемен жалғастыру |
| Connect your wallet | Подключите кошелёк | Әмиянды қосыңыз |
| ZPass watches incoming payments with a viewing key. It can never spend. | ZPass следит за поступлениями по ключу просмотра. Тратить он не может. | ZPass түсімдерді қарау кілті арқылы бақылайды. Ол жұмсай алмайды. |
| Viewing key | Ключ просмотра | Қарау кілті |
| Sync | Синхронизация | Синхрондау |
| Starts with uviewtest1. In Zingo: Settings → Export viewing key. | Начинается с uviewtest1. В Zingo: Настройки → Экспорт ключа просмотра. | uviewtest1 деп басталады. Zingo-да: Баптаулар → Қарау кілтін экспорттау. |
| Scan from block | Сканировать с блока | Осы блоктан сканерлеу |
| Default: current height minus 1000 | По умолчанию: текущая высота минус 1000 | Әдепкі: ағымдағы биіктік минус 1000 |
| Profile address to verify | Адрес профиля для проверки | Тексерілетін профиль мекенжайы |
| From your zcash.me profile | Из вашего профиля zcash.me | zcash.me профиліңізден |
| This is not a testnet viewing key. It must start with uviewtest1. | Это не ключ просмотра тестнета. Он должен начинаться с uviewtest1. | Бұл тестнеттің қарау кілті емес. Ол uviewtest1 деп басталуы керек. |
| Connect the wallet | Подключить кошелёк | Әмиянды қосу |
| Sync takes a few minutes. | Синхронизация займёт несколько минут. | Синхрондау бірнеше минут алады. |
| What this key shows ZPass | Что этот ключ открывает сервису | Бұл кілт сервиске нені ашады |
| Incoming and outgoing payments of this wallet, with memos. | Входящие и исходящие платежи этого кошелька, вместе с memo. | Осы әмиянның кіріс-шығыс төлемдері, memo-мен бірге. |
| It cannot spend. A viewing key only reads. | Тратить им нельзя. Ключ просмотра только читает. | Онымен жұмсау мүмкін емес. Қарау кілті тек оқиды. |
| It is never returned by the API or shown again. | Он не отдаётся через API и больше не показывается. | Ол API арқылы берілмейді және қайта көрсетілмейді. |
| Use a wallet made for this event. Self-hosting ZPass removes the need to trust the operator. | Заведите отдельный кошелёк под событие. Свой сервер ZPass снимает вопрос доверия оператору. | Іс-шараға бөлек әмиян ашыңыз. ZPass-ты өз серверіңізде орналастырсаңыз, операторға сенудің қажеті болмайды. |
| state: syncing | состояние: синхронизация | күй: синхрондау |
| Syncing the wallet… | Синхронизируем кошелёк… | Әмиян синхрондалуда… |
| Block 3 412 400 of 3 412 760, about 2 minutes left. | Блок 3 412 400 из 3 412 760, осталось около 2 минут. | 3 412 760 блоктың 3 412 400-і, шамамен 2 минут қалды. |
| You can create an offer while this finishes. | Можно создать предложение, пока идёт синхронизация. | Синхрондау жүріп жатқанда ұсыныс жасай аласыз. |
| state: verified | состояние: подтверждено | күй: расталды |
| The address in your zcash.me profile belongs to this viewing key. Buyers see the mark on your pages. | Адрес из профиля zcash.me принадлежит этому ключу просмотра. Покупатели увидят отметку на ваших страницах. | zcash.me профиліндегі мекенжай осы қарау кілтіне тиесілі. Сатып алушылар беттеріңізде белгіні көреді. |
| Create the first offer | Создать первое предложение | Алғашқы ұсынысты жасау |
| state: not verified | состояние: не подтверждено | күй: расталмады |
| Address not verified | Адрес не подтверждён | Мекенжай расталмады |
| The profile address does not belong to this viewing key. The wallet works, but your pages will not carry the mark. | Адрес из профиля не принадлежит этому ключу просмотра. Кошелёк работает, но отметки на ваших страницах не будет. | Профильдегі мекенжай осы қарау кілтіне тиесілі емес. Әмиян жұмыс істейді, бірақ беттеріңізде белгі болмайды. |
| Use another viewing key | Указать другой ключ просмотра | Басқа қарау кілтін көрсету |
| Continue without the mark | Продолжить без отметки | Белгісіз жалғастыру |
| Dashboard | Кабинет | Кабинет |
| Wallet synced, block 3 412 761 | Кошелёк синхронизирован, блок 3 412 761 | Әмиян синхрондалды, блок 3 412 761 |
| Paid orders | Оплаченные заказы | Төленген тапсырыстар |
| 23 tickets · 2 courses · 23 donations | 23 билета · 2 курса · 23 доната | 23 билет · 2 курс · 23 қайырымдылық |
| Need attention | Требуют внимания | Назар қажет |
| 1 underpaid · 1 spend without a description | 1 недоплата · 1 трата без описания | 1 толық төленбеген · 1 сипаттамасыз шығыс |
| Offers | Предложения | Ұсыныстар |
| Title | Название | Атауы |
| Type | Тип | Түрі |
| Copy link | Ссылка | Сілтеме |
| Describe spends | Описать траты | Шығыстарды сипаттау |
| Recent orders | Последние заказы | Соңғы тапсырыстар |
| Offer | Предложение | Ұсыныс |
| Status | Статус | Күйі |
| Received, ZEC | Получено, ZEC | Алынды, ZEC |
| memo: another key | memo: другой ключ | memo: басқа кілт |
| You see amounts and pass numbers. There is no buyer name, email or sender address to see. | Вы видите суммы и номера пропусков. Имени, почты и адреса отправителя нет. | Сіз сомалар мен рұқсат нөмірлерін көресіз. Сатып алушының аты, поштасы, жіберуші мекенжайы жоқ. |
| Synced | Синхронизирован | Синхрондалды |
| 1 underpaid order and 1 spend without a description. | 1 недоплата и 1 трата без описания. | 1 толық төленбеген тапсырыс және 1 сипаттамасыз шығыс. |
| Review | Посмотреть | Қарау |
| 23 / 60 paid | 23 / 60 оплачено | 23 / 60 төленді |
| Open door check | Открыть проверку на входе | Кіру тексеруін ашу |
| 2 paid | 2 оплачено | 2 төленді |
| New event | Новое событие | Жаңа іс-шара |
| Tickets with a seat limit and one entry per pass. | Билеты с лимитом мест и одним входом по пропуску. | Орын шегі бар, бір рұқсатқа бір кіру билеттері. |
| An evening for people who build on Zcash in Kazakhstan… | Вечер для тех, кто строит на Zcash в Казахстане… | Қазақстанда Zcash негізінде жасайтындарға арналған кеш… |
| Description | Описание | Сипаттама |
| Markdown works. | Можно Markdown. | Markdown жарайды. |
| Price in tenge | Цена в тенге | Теңгедегі баға |
| Buyers pay in ZEC at a rate held for 20 minutes. It is not a settlement in tenge. | Покупатели платят в ZEC по курсу, который держится 20 минут. Это не расчёт в тенге. | Сатып алушылар 20 минут сақталатын бағаммен ZEC төлейді. Бұл теңгемен есеп айырысу емес. |
| Starts at | Начало | Басталуы |
| 20 Dec 2026, 19:00 | 20.12.2026, 19:00 | 20.12.2026, 19:00 |
| Astana time (UTC+5) | Время Астаны (UTC+5) | Астана уақыты (UTC+5) |
| Sales stop when all seats are paid. | Продажа остановится, когда все места оплачены. | Барлық орын төленгенде сату тоқтайды. |
| Enter at least 1 seat. | Укажите хотя бы 1 место. | Кемінде 1 орын көрсетіңіз. |
| Publish the event | Опубликовать событие | Іс-шараны жариялау |
| Cancel | Отмена | Болдырмау |
| What buyers see | Так увидят покупатели | Сатып алушылар осылай көреді |
| After publishing you get a secret door-check link. Open it on the tablet at the entrance. | После публикации вы получите секретную ссылку проверки. Откройте её на планшете у входа. | Жариялағаннан кейін құпия тексеру сілтемесін аласыз. Оны кіреберістегі планшетте ашыңыз. |
| Page | Страница | Бет |
| File | Файл | Файл |
| Private link | Закрытая ссылка | Жабық сілтеме |
| New course | Новый курс | Жаңа курс |
| Content the buyer can open as often as they like. | Контент, который покупатель открывает сколько угодно раз. | Сатып алушы қалағанынша аша алатын контент. |
| From ZIP-321 payment requests to viewing keys… | От платёжных запросов ZIP-321 до ключей просмотра… | ZIP-321 төлем сұрауларынан қарау кілттеріне дейін… |
| What the pass opens | Что открывает пропуск | Рұқсат нені ашады |
| Drop a file here | Перетащите файл сюда | Файлды осында сүйреңіз |
| Up to 50 MB. Stored on the ZPass server. | До 50 МБ. Хранится на сервере ZPass. | 50 МБ-қа дейін. ZPass серверінде сақталады. |
| Choose a file | Выбрать файл | Файл таңдау |
| Uploading: 3.0 of 4.2 MB | Загрузка: 3,0 из 4,2 МБ | Жүктелуде: 4,2 МБ-тың 3,0-і |
| Publish the course | Опубликовать курс | Курсты жариялау |
| New fundraiser | Новый сбор | Жаңа жинау |
| Any amount from donors, a public feed and a public spending report. | Любая сумма от доноров, публичная лента и публичный отчёт о тратах. | Донорлардан кез келген сома, ашық таспа және ашық шығыс есебі. |
| We are buying four used laptops for the after-school coding club… | Покупаем четыре ноутбука б/у для школьного кружка программирования… | Мектептегі бағдарламалау үйірмесіне төрт қолданылған ноутбук сатып аламыз… |
| What becomes public | Что станет публичным | Не ашық болады |
| Every incoming amount with its day and pass number, and every outgoing payment of this wallet with your description. Spends you leave blank are shown as “No description”. | Каждое поступление с днём и номером пропуска и каждый исходящий платёж этого кошелька с вашим описанием. Траты без описания так и показываются: «Без описания». | Әр түсім күнімен және рұқсат нөмірімен, сондай-ақ осы әмиянның әр шығыс төлемі сіздің сипаттамаңызбен. Сипаттамасыз шығыстар «Сипаттамасыз» деп көрсетіледі. |
| I understand: the report is public and covers this wallet only. | Понимаю: отчёт публичен и покрывает только этот кошелёк. | Түсінемін: есеп ашық және тек осы әмиянды қамтиды. |
| Publish the fundraiser | Опубликовать сбор | Жинауды жариялау |
| Spending report | Отчёт о тратах | Шығыс есебі |
| Outgoing payments of your registered wallet. Describe each one: donors see the amount, block, transaction and your words. Recipient addresses stay private. | Исходящие платежи зарегистрированного кошелька. Опишите каждый: доноры видят сумму, блок, транзакцию и ваши слова. Адреса получателей остаются приватными. | Тіркелген әмиянның шығыс төлемдері. Әрқайсысын сипаттаңыз: донорлар соманы, блокты, транзакцияны және сөзіңізді көреді. Алушылардың мекенжайлары құпия қалады. |
| 1 spend has no description. It is already public as “No description”. | 1 трата без описания. Она уже видна всем как «Без описания». | 1 шығыстың сипаттамасы жоқ. Ол қазірдің өзінде «Сипаттамасыз» деп бәріне көрінеді. |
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
| We do not know this order. If you paid, the pass is still in “My passes”. | Такого заказа нет. Если вы платили, пропуск остался в «Моих пропусках». | Мұндай тапсырыс жоқ. Төлеген болсаңыз, рұқсат «Менің рұқсаттарым» бөлімінде. |
| Something broke on our side | Что-то сломалось у нас | Бізде бірдеңе бұзылды |
| Your pass and payment are safe. Try again in a minute. | Пропуск и платёж в безопасности. Попробуйте через минуту. | Рұқсат пен төлем қауіпсіз. Бір минуттан кейін қайталап көріңіз. |
| To the home page | На главную | Басты бетке |
| Try again | Попробовать снова | Қайталап көру |
| Link copied | Ссылка скопирована | Сілтеме көшірілді |
| Payment request copied | Запрос на оплату скопирован | Төлем сұрауы көшірілді |
| No connection. Trying again… | Нет связи. Пробуем снова… | Байланыс жоқ. Қайталап көрудеміз… |
| Retry | Повторить | Қайталау |
| Too many attempts. Wait a minute. | Слишком много попыток. Подождите минуту. | Тым көп әрекет. Бір минут күтіңіз. |
| Awaiting payment | Ждёт оплаты | Төлемді күтуде |
| Used at the door | Вход выполнен | Кіру орындалды |

