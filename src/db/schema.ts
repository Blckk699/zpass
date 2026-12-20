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
  adminToken: text("admin_token").unique(), // fallback login link token (ticket #10); dashboard session for seeded org (ticket #5)
  createdAt: integer("created_at").notNull(),
});

export type OfferType = "event" | "course" | "fundraiser" | "ai"; // "ai" = ZPass AI credit pack (#38)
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
  contentKind: text("content_kind").$type<ContentKind>(), // courses only
  contentMd: text("content_md"),
  contentFilePath: text("content_file_path"),
  contentFileName: text("content_file_name"),
  contentUrl: text("content_url"),
  checkerToken: text("checker_token"), // events only: secret for /check/<offerId>#t=…
  minConf: integer("min_conf").notNull().default(1),
  aiCredits: integer("ai_credits"), // "ai" credit packs only (#38): AI requests a paid pass of this offer may make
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

/** ZPass AI (#38): credits spent per paid pass of an "ai" offer. Balance = offer.aiCredits - used. */
export const aiUsage = sqliteTable("ai_usage", {
  orderId: text("order_id")
    .primaryKey()
    .references(() => orders.id),
  used: integer("used").notNull().default(0),
});

export type AiRequestStatus = "pending" | "ok" | "failed";

/**
 * ZPass AI (#38): one row per signed request. The nonce primary key is the replay guard.
 * Deliberately no order id and no prompt text: only what the unit-economics block needs.
 */
export const aiRequests = sqliteTable("ai_requests", {
  nonce: text("nonce").primaryKey(),
  offerId: text("offer_id")
    .notNull()
    .references(() => offers.id),
  product: text("product").notNull(), // "tutor" | "translate"
  status: text("status").$type<AiRequestStatus>().notNull().default("pending"),
  chargedCents: real("charged_cents"), // Overpay charge in US cents, when known
  createdAt: integer("created_at").notNull(),
});
