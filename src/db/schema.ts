// ZPass database schema (spec §5). SQLite via Drizzle. Shared by every ticket — change it only in core PRs.
// Times are unix milliseconds. Money is zatoshis (integer) or whole tenge.
import { integer, primaryKey, sqliteTable, text, real } from "drizzle-orm/sqlite-core";

export const organizers = sqliteTable("organizers", {
  id: text("id").primaryKey(),
  zcashmeSub: text("zcashme_sub").unique(), // OIDC sub = unified address (ticket #10); null for seeded/admin-link organizers
  profileName: text("profile_name").notNull(),
  profileUrl: text("profile_url"),
  ufvk: text("ufvk").notNull(), // secret: never return from any API
  birthday: integer("birthday").notNull(),
  zecdWallet: text("zecd_wallet").notNull().unique(), // fleet wallet name, served at /wallet/<name>
  addressVerified: integer("address_verified", { mode: "boolean" }).notNull().default(false),
  // Legacy plaintext sign-in token. Since #64 it is moved to adminTokenHash on startup (src/db/index.ts) and left null.
  adminToken: text("admin_token").unique(),
  // #64: hex SHA-256 of the sign-in link token (/login/link#k=<token>). The token itself is shown once, never stored.
  adminTokenHash: text("admin_token_hash").unique(),
  createdAt: integer("created_at").notNull(),
});

/** #64: organizer sign-in sessions. The cookie holds a random token; only its SHA-256 is stored here. */
export const organizerSessions = sqliteTable("organizer_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  organizerId: text("organizer_id")
    .notNull()
    .references(() => organizers.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
  createdAt: integer("created_at").notNull(),
});

export type OfferType = "event" | "course" | "fundraiser";
export type ContentKind = "page" | "file" | "link";

export const offers = sqliteTable("offers", {
  id: text("id").primaryKey(),
  organizerId: text("organizer_id")
    .notNull()
    .references(() => organizers.id),
  type: text("type").$type<OfferType>().notNull(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  descriptionMd: text("description_md").notNull().default(""),
  priceKzt: integer("price_kzt"), // null for fundraisers (free amount)
  goalKzt: integer("goal_kzt"), // fundraisers only, optional
  capacity: integer("capacity"), // events only
  startsAt: integer("starts_at"), // events only
  venue: text("venue"), // events only, optional: where it happens ("SmArt.Point, Almaty")
  contentKind: text("content_kind").$type<ContentKind>(), // courses only
  contentMd: text("content_md"),
  contentFilePath: text("content_file_path"),
  contentFileName: text("content_file_name"),
  contentUrl: text("content_url"),
  checkerToken: text("checker_token"), // events only: secret for /check/<offerId>#t=…
  minConf: integer("min_conf").notNull().default(1),
  validityDays: integer("validity_days"), // memberships (#41): a paid pass is valid this many days; null = one-off
  // Stream donations (#36): a fundraiser with an overlay token is a streamer page. Secret: the OBS alert overlay URL
  // /overlay/<token> is held by the organizer only; never return it from public APIs.
  overlayToken: text("overlay_token").unique(),
  createdAt: integer("created_at").notNull(),
});

export type OrderStatus = "awaiting" | "seen" | "paid" | "underpaid";

export const orders = sqliteTable("orders", {
  id: text("id").primaryKey(),
  offerId: text("offer_id")
    .notNull()
    .references(() => offers.id),
  pubkey: text("pubkey").notNull(), // buyer's Ed25519 public key, hex
  address: text("address").notNull().unique(), // fresh UA from zecd getnewaddress (match key)
  quoteZat: integer("quote_zat").notNull(),
  quoteRateKzt: real("quote_rate_kzt").notNull(), // KZT per 1 ZEC at quote time
  quoteExpiresAt: integer("quote_expires_at").notNull(),
  amountKzt: integer("amount_kzt").notNull(), // price (or donor-chosen amount) in tenge
  status: text("status").$type<OrderStatus>().notNull().default("awaiting"),
  receivedZat: integer("received_zat").notNull().default(0),
  txid: text("txid"), // first matching tx
  blockHeight: integer("block_height"),
  blockTime: integer("block_time"), // unix ms of the confirming block, if known
  memoPubkeyMatch: integer("memo_pubkey_match", { mode: "boolean" }), // null = no ZPass memo seen
  firstSeenAt: integer("first_seen_at"),
  paidAt: integer("paid_at"),
  // Stream donations (#36): the donor's message, also carried in the memo after the ZPASS1 line.
  donorMessage: text("donor_message"),
  donorMessageHidden: integer("donor_message_hidden", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at").notNull(),
});

/** Outgoing payments of an organizer wallet (ticket #9). Filled by the worker from category=send. */
export const spends = sqliteTable(
  "spends",
  {
    organizerId: text("organizer_id")
      .notNull()
      .references(() => organizers.id),
    txid: text("txid").notNull(),
    outindex: integer("outindex").notNull(),
    amountZat: integer("amount_zat").notNull(),
    blockHeight: integer("block_height"),
    blockTime: integer("block_time"),
    offerId: text("offer_id").references(() => offers.id), // fundraiser it is attributed to
    label: text("label"),
    createdAt: integer("created_at").notNull(),
  },
  (t) => [primaryKey({ columns: [t.txid, t.outindex] })],
);

export type ChallengePurpose = "checkin" | "access";
export type ChallengeStatus = "open" | "ok" | "rejected" | "expired";

export const challenges = sqliteTable("challenges", {
  id: text("id").primaryKey(), // 32 random bytes, hex
  offerId: text("offer_id")
    .notNull()
    .references(() => offers.id),
  purpose: text("purpose").$type<ChallengePurpose>().notNull(),
  status: text("status").$type<ChallengeStatus>().notNull().default("open"),
  resultOrderId: text("result_order_id"),
  rejectReason: text("reject_reason"),
  expiresAt: integer("expires_at").notNull(),
  createdAt: integer("created_at").notNull(),
});

/** One row per admitted pass: the primary key makes check-in single-use (ticket #6). */
export const checkins = sqliteTable("checkins", {
  orderId: text("order_id")
    .primaryKey()
    .references(() => orders.id),
  checkedAt: integer("checked_at").notNull(),
});

/** Membership entries (#41): multi-entry check-ins of time-limited passes, keyed by pass pubkey (renewals share it). */
export const membershipEntries = sqliteTable("membership_entries", {
  challengeId: text("challenge_id")
    .primaryKey()
    .references(() => challenges.id),
  offerId: text("offer_id")
    .notNull()
    .references(() => offers.id),
  pubkey: text("pubkey").notNull(),
  checkedAt: integer("checked_at").notNull(),
});

/** Course access sessions (ticket #7). Token is sent as an httpOnly cookie. */
export const accessSessions = sqliteTable("access_sessions", {
  token: text("token").primaryKey(),
  orderId: text("order_id")
    .notNull()
    .references(() => orders.id),
  expiresAt: integer("expires_at").notNull(),
});

/** Worker bookkeeping: last sync per organizer wallet. */
export const syncState = sqliteTable("sync_state", {
  organizerId: text("organizer_id")
    .primaryKey()
    .references(() => organizers.id),
  lastSyncAt: integer("last_sync_at").notNull(),
  lastError: text("last_error"),
});

// ---- Telegram bot (#39 paid channel access, #40 payment requests). Telegram ids are stored as text. ----

/** Bot process state (key/value): `username` from getMe, `heartbeat` (ms). The web app reads it to build t.me links. */
export const tgState = sqliteTable("tg_state", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export type TgCodeKind = "user" | "chat";

/** One-time codes shown on /dashboard/telegram: `user` links the organizer's Telegram account, `chat` links an offer to a chat. */
export const tgLinkCodes = sqliteTable("tg_link_codes", {
  code: text("code").primaryKey(),
  kind: text("kind").$type<TgCodeKind>().notNull(),
  organizerId: text("organizer_id")
    .notNull()
    .references(() => organizers.id),
  offerId: text("offer_id").references(() => offers.id),
  expiresAt: integer("expires_at").notNull(),
  usedAt: integer("used_at"),
  createdAt: integer("created_at").notNull(),
});

/** Telegram account → organizer (who may create payment requests in the bot). */
export const tgOrganizerUsers = sqliteTable("tg_organizer_users", {
  tgUserId: text("tg_user_id").primaryKey(),
  organizerId: text("organizer_id")
    .notNull()
    .references(() => organizers.id),
  linkedAt: integer("linked_at").notNull(),
});

/** Offer → Telegram channel/group the bot admits paid passes to. */
export const tgChats = sqliteTable("tg_chats", {
  offerId: text("offer_id")
    .primaryKey()
    .references(() => offers.id),
  chatId: text("chat_id").notNull(),
  chatTitle: text("chat_title"),
  linkedAt: integer("linked_at").notNull(),
});

export type TgJoinStatus = "open" | "ok" | "rejected" | "expired";

/** A join challenge: the buyer signs `ZPASS1|telegram|<id>|<offerId>` on /tg/join/<id>; the bot then sends an invite. */
export const tgJoins = sqliteTable("tg_joins", {
  id: text("id").primaryKey(), // 32 random bytes, hex
  offerId: text("offer_id")
    .notNull()
    .references(() => offers.id),
  tgUserId: text("tg_user_id").notNull(),
  status: text("status").$type<TgJoinStatus>().notNull().default("open"),
  rejectReason: text("reject_reason"),
  orderId: text("order_id"),
  inviteSentAt: integer("invite_sent_at"),
  expiresAt: integer("expires_at").notNull(),
  createdAt: integer("created_at").notNull(),
});

/** One pass = one Telegram account. Keyed by the pass fingerprint, never by names. */
export const tgPassBindings = sqliteTable("tg_pass_bindings", {
  passFingerprint: text("pass_fingerprint").primaryKey(),
  offerId: text("offer_id")
    .notNull()
    .references(() => offers.id),
  tgUserId: text("tg_user_id").notNull(),
  boundAt: integer("bound_at").notNull(),
});

export type TgCurrency = "kzt" | "zec";

/** A payment request made in the bot. Funds go to fresh addresses of the requester's own watch-only wallet. */
export const tgRequests = sqliteTable("tg_requests", {
  id: text("id").primaryKey(),
  organizerId: text("organizer_id")
    .notNull()
    .references(() => organizers.id),
  tgUserId: text("tg_user_id").notNull(),
  currency: text("currency").$type<TgCurrency>().notNull(),
  amountKzt: integer("amount_kzt"), // kzt requests: total in tenge
  amountZat: integer("amount_zat"), // zec requests: total in zatoshis
  note: text("note").notNull().default(""),
  parts: integer("parts").notNull().default(1), // group split: number of shares
  createdAt: integer("created_at").notNull(),
});

export type TgSlotStatus = "open" | "awaiting" | "seen" | "paid";

/** One share of a request. Address and quote are allocated when a payer claims it. */
export const tgRequestSlots = sqliteTable(
  "tg_request_slots",
  {
    requestId: text("request_id")
      .notNull()
      .references(() => tgRequests.id),
    idx: integer("idx").notNull(),
    address: text("address").unique(),
    quoteZat: integer("quote_zat"),
    rateKzt: real("rate_kzt"),
    status: text("status").$type<TgSlotStatus>().notNull().default("open"),
    receivedZat: integer("received_zat").notNull().default(0),
    claimedAt: integer("claimed_at"),
    paidAt: integer("paid_at"),
    notifiedAt: integer("notified_at"),
  },
  (t) => [primaryKey({ columns: [t.requestId, t.idx] })],
);

// Accounts (#37): seed-phrase recovery, nickname + password, end-to-end encrypted pass vault.
export const accounts = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  nickname: text("nickname").notNull().unique(), // normalized (lowercase); metadata, not an identity
  authVerifier: text("auth_verifier").notNull(), // hex SHA-256 of the Argon2id-derived auth key
  recoveryVerifier: text("recovery_verifier").notNull(), // hex SHA-256 of the seed-derived recovery key
  wrappedMaster: text("wrapped_master").notNull(), // AES-GCM(password wrap key, master key)
  kdfVersion: integer("kdf_version").notNull(),
  vault: text("vault"), // AES-GCM(vault key, pass list); null until the first sync
  vaultVersion: integer("vault_version").notNull().default(0),
  vaultUpdatedAt: integer("vault_updated_at"),
  createdAt: integer("created_at").notNull(),
});

export const accountSessions = sqliteTable("account_sessions", {
  tokenHash: text("token_hash").primaryKey(), // hex SHA-256 of the cookie value; the token itself is never stored
  accountId: text("account_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
  createdAt: integer("created_at").notNull(),
});
