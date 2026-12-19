# ZPass: видео и сдача (#12)

Дедлайн: **воскресенье 20.12.2026, 23:59 по Астане (18:59 UTC)**. Внутренний дедлайн: **22:00**.
Источник правил: `docs/zcash-build-weekend-guide.md`, разделы 14 и 19.

## 1. Подготовка к записи (за 30 минут)
- [ ] Записываем на **https://zpass.systm.kz** (если сервер не поднят — на `localhost:3000`, это допустимо).
- [ ] Свежий `npm run seed`, worker запущен, zecd синхронизирован.
- [ ] На тестнет-кошельке покупателя есть ≥ 0.05 TAZ (кран https://faucet.testnet.valargroup.dev, 0.125 в сутки).
- [ ] **Один заказ заранее оплачен и подтверждён:** блок приходит примерно за 25 с, но бывают паузы. Ждать в кадре нельзя.
- [ ] На кошельке организатора есть одна исходящая трата для отчёта.
- [ ] Язык интерфейса — **EN**. Окна браузера без лишних вкладок, закладок и уведомлений.
- [ ] **В кадре нет:** UFVK, seed-фраз, админ-ссылок `?k=…`, ссылок-бэкапов `#k=…`, `.env`, телефонов и email.
- [ ] Телефон для сканирования QR на входе — тот, с которого покупали билет.

## 2. Сценарий видео (≤ 3:00, English, голос за кадром)

| Время | Что на экране | Что говорим (примерно) |
|---|---|---|
| 0:00–0:20 | Главная ZPass | "Buying a ticket or donating usually means handing over your email, phone and card. ZPass: you pay in shielded ZEC and get an anonymous pass — no account, no email." |
| 0:20–0:45 | `/login` → создать организатора → `/dashboard/wallet` (UFVK уже подключён, значок **Address verified**) → создать событие в тенге | "The organizer connects a viewing key: ZPass can see payments but can never spend. The address badge proves the public address belongs to that wallet." |
| 0:45–1:30 | `/o/<event>` → **Buy ticket** → QR (сумма в ZEC и ₸, таймер) → оплата из кошелька → **seen** → **paid**. Затем экран контролёра → скан телефоном → **зелёный**. Повторный скан → **красный `already_used`** | "The browser creates a key pair; the public key travels in the encrypted memo. One block later the pass is paid. At the door the phone signs a one-time challenge: admitted. The same pass again: rejected." |
| 1:30–2:05 | Курс: **Open course** → контент. Сбор: донат → строка **"this is your donation"** только в этом браузере | "Courses open after a signature. Donors stay anonymous but can verify their donation landed." |
| 2:05–2:30 | `/dashboard/spends`: трата → привязать к сбору, подпись → публичная страница: Raised / Spent / Remaining | "Outgoing payments are read with the same viewing key, labelled by the organizer and shown publicly, without recipient addresses." |
| 2:30–3:00 | Таблица «Who can see what» из README, слово **testnet**, URL | "Zcash hides sender, amount and memo; the pass key in the memo is an audit trail the organizer can check. Limitations are in the README. Testnet only. github.com/Blckk699/zpass" |

Если не укладываемся: сокращаем курс до 10 секунд, онбординг показываем уже подключённым.

## 3. Финальный коммит
- [ ] Все PR смёрджены в `main`, `git pull`.
- [ ] Проверка с чистого клона по README прошла (см. раздел 5).
- [ ] `git rev-parse HEAD` — **полный 40-символьный хеш** (ветка или короткий хеш не принимаются). После этого в `main` ничего не пушим.

## 4. Отправка (делает человек: нужен телефон +7 и email участников)
1. [ ] Видео публикуем в Telegram: **https://t.me/zcashkz/595**. Копируем ссылку **на само сообщение** с видео (`https://t.me/zcashkz/…`).
2. [ ] Форма **https://buildz.cash/submit**:
   - полное имя и личный email отправителя — **тот же, что в Luma**;
   - телефон Казахстана `+7…`;
   - email участников (до трёх) — те же, что в их регистрациях Luma;
   - университет или организация (можно None/Other);
   - challenge: **I. Payments, Finance & Commerce**;
   - репозиторий: `https://github.com/Blckk699/zpass`;
   - полный хеш коммита;
   - ссылка на Telegram-сообщение с видео.
3. [ ] Дождаться подтверждения и **сохранить номер отправки**.
4. [ ] Отправить до **22:00** (жёсткий дедлайн 23:59).

## 5. Проверка с чистого клона (сделано 19.12 на `main` b263956)
macOS + OrbStack (Docker 29.8), Node 24, отдельный compose-проект:
`git clone` → `npm ci` (≈ 5 с) → `cp .env.example .env` + пароль → `docker compose up -d --build` → `npm run seed`
(кошелёк и 3 демо-предложения) → `npm test` (13 файлов, 107 тестов) → `npm run typecheck` → `npx next build` →
`next start` + `npm run worker`: `/`, `/o/demo-meetup`, `/o/demo-course`, `/o/demo-fundraiser`, `/my`, `/dashboard`
отдают 200, `POST /api/orders` возвращает адрес, сумму и ZIP-321 URI, воркер синхронизирует каждые 10 с.
**Повторить после слияния #9 и #10 на финальном коммите.**
