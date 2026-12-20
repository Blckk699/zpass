// Challenge–signature engine (ticket #4, spec §6.6–6.7). Server-only.
// A challenge is a short-lived nonce bound to one offer and one purpose. The buyer's browser signs
// `ZPASS1|<purpose>|<challengeId>|<offerId>` with the pass key; the server checks the order and the
// signature and applies the purpose effect (check-in once, or a course access session) atomically.
import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { getDb, schema, type DB } from "../db";
import { verifyChallenge } from "./crypto";
import { newSecret } from "./ids";
import { entryDecision, lastEntryAt, passValidity } from "./membership";
import { fingerprint, type ChallengePurpose } from "./protocol";

export const CHECKIN_TTL_MS = 60_000;
export const ACCESS_TTL_MS = 5 * 60_000;
export const ACCESS_SESSION_TTL_MS = 24 * 60 * 60_000;
export const ACCESS_COOKIE = "zpass_access";

export const REJECT_REASONS = [
  "not_paid",
  "already_used",
  "bad_signature",
  "wrong_event",
  "expired",
  "unknown_order",
  "membership_expired", // #41: time-limited pass past its valid-until
  "cooldown", // #41: same membership pass admitted moments ago
] as const;
export type RejectReason = (typeof REJECT_REASONS)[number];

export function isPurpose(v: unknown): v is ChallengePurpose {
  return v === "checkin" || v === "access";
}

function sameSecret(a: string, b: string): boolean {
  // Hash first so lengths match and the comparison is constant-time.
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export type CreateResult =
  | { ok: true; id: string; expiresAt: number }
  | { ok: false; error: "unknown_offer" | "bad_purpose" | "forbidden" };

/**
 * Create a challenge. `checkin` needs an event offer and its checker token; `access` needs a course.
 */
export function createChallenge(
  offerId: string,
  purpose: ChallengePurpose,
  checkerToken?: string | null,
  opts: { db?: DB; now?: number } = {},
): CreateResult {
  const db = opts.db ?? getDb();
  const now = opts.now ?? Date.now();
  if (!isPurpose(purpose)) return { ok: false, error: "bad_purpose" };
  const offer = db.select().from(schema.offers).where(eq(schema.offers.id, offerId)).get();
  if (!offer) return { ok: false, error: "unknown_offer" };
  if (purpose === "checkin") {
    if (offer.type !== "event") return { ok: false, error: "bad_purpose" };
    if (!offer.checkerToken || typeof checkerToken !== "string" || !sameSecret(checkerToken, offer.checkerToken))
      return { ok: false, error: "forbidden" };
  } else if (offer.type !== "course") {
    return { ok: false, error: "bad_purpose" };
  }
  const id = newSecret();
  const expiresAt = now + (purpose === "checkin" ? CHECKIN_TTL_MS : ACCESS_TTL_MS);
  db.insert(schema.challenges).values({ id, offerId, purpose, status: "open", expiresAt, createdAt: now }).run();
  return { ok: true, id, expiresAt };
}

export interface ChallengeView {
  id: string;
  offerId: string;
  offerSlug: string;
  offerTitle: string;
  purpose: ChallengePurpose;
  status: "open" | "ok" | "rejected" | "expired";
  rejectReason?: RejectReason;
  /** Fingerprint of the admitted pass, only when status is `ok`. */
  fingerprint?: string;
  /** Memberships (#41): valid-until of the admitted pass, only when status is `ok`. */
  validUntil?: number;
  expiresAt: number;
}

/** Public status of a challenge (checker screen, /c page). No order data except the admitted pass fingerprint. */
export function getChallengeView(id: string, opts: { db?: DB; now?: number } = {}): ChallengeView | null {
  const db = opts.db ?? getDb();
  const now = opts.now ?? Date.now();
  const row = db
    .select({ ch: schema.challenges, slug: schema.offers.slug, title: schema.offers.title })
    .from(schema.challenges)
    .innerJoin(schema.offers, eq(schema.offers.id, schema.challenges.offerId))
    .where(eq(schema.challenges.id, id))
    .get();
  if (!row) return null;
  const { ch } = row;
  const view: ChallengeView = {
    id: ch.id,
    offerId: ch.offerId,
    offerSlug: row.slug,
    offerTitle: row.title,
    purpose: ch.purpose,
    status: ch.status === "open" && ch.expiresAt <= now ? "expired" : ch.status,
    expiresAt: ch.expiresAt,
  };
  if (view.status === "rejected" && ch.rejectReason) view.rejectReason = ch.rejectReason as RejectReason;
  if (view.status === "expired") view.rejectReason = "expired";
  if (view.status === "ok" && ch.resultOrderId) {
    const order = db
      .select({ pubkey: schema.orders.pubkey, days: schema.offers.validityDays })
      .from(schema.orders)
      .innerJoin(schema.offers, eq(schema.offers.id, schema.orders.offerId))
      .where(eq(schema.orders.id, ch.resultOrderId))
      .get();
    if (order) view.fingerprint = fingerprint(order.pubkey);
    if (order?.days) view.validUntil = passValidity(ch.offerId, order.pubkey, order.days, db).validUntil ?? undefined;
  }
  return view;
}

export interface RespondInput {
  orderId: string;
  pubkey: string;
  sig: string;
}

export type RespondResult =
  | { ok: true; purpose: ChallengePurpose; offerId: string; accessToken?: string; accessExpiresAt?: number }
  | { ok: false; reason: RejectReason };

/**
 * Answer a challenge. Returns null if the challenge does not exist.
 * The signature is verified first (async), then every check and effect runs in ONE SQLite transaction,
 * so a challenge is answered exactly once and a pass is checked in at most once.
 */
export async function respond(
  challengeId: string,
  input: RespondInput,
  opts: { db?: DB; now?: number } = {},
): Promise<RespondResult | null> {
  const db = opts.db ?? getDb();
  const pre = db.select().from(schema.challenges).where(eq(schema.challenges.id, challengeId)).get();
  if (!pre) return null;
  // Purpose and offer of a challenge never change, so verifying against `pre` is safe.
  const sigOk =
    /^[0-9a-f]{64}$/.test(input.pubkey) &&
    /^[0-9a-f]{128}$/.test(input.sig) &&
    (await verifyChallenge(input.pubkey, input.sig, pre.purpose, pre.id, pre.offerId));
  const now = opts.now ?? Date.now();

  return db.transaction((tx): RespondResult => {
    const ch = tx.select().from(schema.challenges).where(eq(schema.challenges.id, challengeId)).get()!;
    if (ch.status !== "open") return { ok: false, reason: "expired" }; // answered once already
    if (ch.expiresAt <= now) {
      tx.update(schema.challenges)
        .set({ status: "expired", rejectReason: "expired" })
        .where(eq(schema.challenges.id, ch.id))
        .run();
      return { ok: false, reason: "expired" };
    }
    const reject = (reason: RejectReason): RespondResult => {
      tx.update(schema.challenges)
        .set({ status: "rejected", rejectReason: reason })
        .where(eq(schema.challenges.id, ch.id))
        .run();
      return { ok: false, reason };
    };
    const order = tx.select().from(schema.orders).where(eq(schema.orders.id, input.orderId)).get();
    if (!order) return reject("unknown_order");
    if (order.offerId !== ch.offerId) return reject("wrong_event");
    const validityDays =
      tx.select({ d: schema.offers.validityDays }).from(schema.offers).where(eq(schema.offers.id, ch.offerId)).get()?.d ?? null;
    // Memberships (#41): the presented order may be an unpaid renewal; validity comes from every paid order of the key.
    if (!validityDays && order.status !== "paid") return reject("not_paid");
    if (order.pubkey !== input.pubkey || !sigOk) return reject("bad_signature");

    let accessToken: string | undefined;
    let accessExpiresAt: number | undefined;
    let passValidUntil: number | null = null;
    if (validityDays) {
      const v = passValidity(ch.offerId, order.pubkey, validityDays, tx);
      const d = entryDecision(v, ch.purpose === "checkin" ? lastEntryAt(ch.offerId, order.pubkey, tx) : null, now);
      if (!d.ok) return reject(d.reason);
      passValidUntil = v.validUntil;
    }
    if (ch.purpose === "checkin" && validityDays) {
      // Multi-entry: one row per admitted challenge (the challenge itself can only be answered once).
      tx.insert(schema.membershipEntries).values({ challengeId: ch.id, offerId: ch.offerId, pubkey: order.pubkey, checkedAt: now }).run();
    } else if (ch.purpose === "checkin") {
      const res = tx
        .insert(schema.checkins)
        .values({ orderId: order.id, checkedAt: now })
        .onConflictDoNothing()
        .run();
      if (res.changes === 0) return reject("already_used");
    } else {
      accessToken = newSecret();
      accessExpiresAt = Math.min(now + ACCESS_SESSION_TTL_MS, passValidUntil ?? Infinity);
      tx.insert(schema.accessSessions).values({ token: accessToken, orderId: order.id, expiresAt: accessExpiresAt }).run();
    }
    tx.update(schema.challenges)
      .set({ status: "ok", rejectReason: null, resultOrderId: order.id })
      .where(eq(schema.challenges.id, ch.id))
      .run();
    return { ok: true, purpose: ch.purpose, offerId: ch.offerId, accessToken, accessExpiresAt };
  });
}

/** True if `token` (the `zpass_access` cookie) is a live access session for a paid order of `offerId`. */
export function hasAccess(offerId: string, token: string | null | undefined, opts: { db?: DB; now?: number } = {}): boolean {
  if (!token || typeof token !== "string") return false;
  const db = opts.db ?? getDb();
  const now = opts.now ?? Date.now();
  const row = db
    .select({ token: schema.accessSessions.token })
    .from(schema.accessSessions)
    .innerJoin(schema.orders, eq(schema.orders.id, schema.accessSessions.orderId))
    .where(
      and(
        eq(schema.accessSessions.token, token),
        gt(schema.accessSessions.expiresAt, now),
        eq(schema.orders.offerId, offerId),
        eq(schema.orders.status, "paid"),
      ),
    )
    .get();
  return !!row;
}

/** Fixed-window in-memory rate limiter (per process). Keys are never logged. */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { start: number; count: number }>();
  return function allow(key: string, now = Date.now()): boolean {
    if (hits.size > 10_000) {
      for (const [k, v] of hits) if (now - v.start >= windowMs) hits.delete(k);
    }
    const h = hits.get(key);
    if (!h || now - h.start >= windowMs) {
      hits.set(key, { start: now, count: 1 });
      return true;
    }
    h.count++;
    return h.count <= limit;
  };
}
