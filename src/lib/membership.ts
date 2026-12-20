// Memberships and subscriptions (#41). Server-only.
// An offer with `validityDays` sells time-limited passes. Validity is not stored: it is computed from every paid
// order of the offer that carries the same pass pubkey (a renewal is a new order, new address, same pubkey in the
// ZPASS1 memo). Each payment adds `validityDays`, starting at max(payment time, current valid-until).
import { and, countDistinct, desc, eq } from "drizzle-orm";
import { getDb, schema, type DB } from "../db";

export const DAY_MS = 24 * 60 * 60_000;
export const VALIDITY_DAYS_MAX = 3660;
/** Same pass admitted again within this window → "cooldown" (stops handing one phone around at the door). */
export const ENTRY_COOLDOWN_MS = (() => {
  const s = Number(process.env.ZPASS_MEMBERSHIP_COOLDOWN_SEC);
  return Number.isFinite(s) && s >= 0 ? s * 1000 : 5 * 60_000;
})();

type PaidOrderTimes = { blockTime: number | null; paidAt: number | null; firstSeenAt?: number | null; createdAt: number };

/** When a payment counts as made: the confirming block's time if known, else when we saw it paid. */
export function paymentTime(o: PaidOrderTimes): number {
  return o.blockTime ?? o.paidAt ?? o.firstSeenAt ?? o.createdAt;
}

export interface Validity {
  /** Start of the current uninterrupted period (null if never paid). */
  validFrom: number | null;
  /** End of validity (null if never paid). */
  validUntil: number | null;
  payments: number;
}

/** Fold payments in time order: each extends from max(payment time, valid-until so far) by `validityDays`. */
export function computeValidity(paymentTimes: number[], validityDays: number): Validity {
  const dur = validityDays * DAY_MS;
  let validFrom: number | null = null;
  let validUntil: number | null = null;
  for (const t of [...paymentTimes].sort((a, b) => a - b)) {
    if (validUntil == null || t > validUntil) {
      validFrom = t;
      validUntil = t + dur;
    } else {
      validUntil += dur;
    }
  }
  return { validFrom, validUntil, payments: paymentTimes.length };
}

export type EntryDecision = { ok: true } | { ok: false; reason: "not_paid" | "membership_expired" | "cooldown" };

/** Door decision for a membership pass. Challenge replay is prevented separately (one answer per challenge). */
export function entryDecision(
  v: Pick<Validity, "validUntil" | "payments">,
  lastEntryAt: number | null,
  now: number,
  cooldownMs = ENTRY_COOLDOWN_MS,
): EntryDecision {
  if (v.payments === 0 || v.validUntil == null) return { ok: false, reason: "not_paid" };
  if (now >= v.validUntil) return { ok: false, reason: "membership_expired" };
  if (lastEntryAt != null && cooldownMs > 0 && now - lastEntryAt < cooldownMs) return { ok: false, reason: "cooldown" };
  return { ok: true };
}

/** Parse the optional "valid for N days" form field. "" → null (one-off pass). */
export function parseValidityDays(v: unknown): number | null | "invalid" {
  const s = typeof v === "string" ? v.trim() : v == null ? "" : String(v);
  if (!s) return null;
  if (!/^\d+$/.test(s)) return "invalid";
  const n = Number(s);
  return n >= 1 && n <= VALIDITY_DAYS_MAX ? n : "invalid";
}

type Tx = Pick<DB, "select">;

export function offerValidityDays(offerId: string, db: Tx = getDb()): number | null {
  return db.select({ d: schema.offers.validityDays }).from(schema.offers).where(eq(schema.offers.id, offerId)).get()?.d ?? null;
}

/** Validity of one pass (offer + pubkey) from its paid orders. */
export function passValidity(offerId: string, pubkey: string, validityDays: number, db: Tx = getDb()): Validity {
  const rows = db
    .select({
      blockTime: schema.orders.blockTime,
      paidAt: schema.orders.paidAt,
      firstSeenAt: schema.orders.firstSeenAt,
      createdAt: schema.orders.createdAt,
    })
    .from(schema.orders)
    .where(and(eq(schema.orders.offerId, offerId), eq(schema.orders.pubkey, pubkey), eq(schema.orders.status, "paid")))
    .all();
  return computeValidity(rows.map(paymentTime), validityDays);
}

export function lastEntryAt(offerId: string, pubkey: string, db: Tx = getDb()): number | null {
  return (
    db
      .select({ at: schema.membershipEntries.checkedAt })
      .from(schema.membershipEntries)
      .where(and(eq(schema.membershipEntries.offerId, offerId), eq(schema.membershipEntries.pubkey, pubkey)))
      .orderBy(desc(schema.membershipEntries.checkedAt))
      .limit(1)
      .get()?.at ?? null
  );
}

/** Distinct passes with at least one paid order (capacity of a membership counts members, not renewals). */
export function memberCount(offerId: string, db: Tx = getDb()): number {
  return (
    db
      .select({ n: countDistinct(schema.orders.pubkey) })
      .from(schema.orders)
      .where(and(eq(schema.orders.offerId, offerId), eq(schema.orders.status, "paid")))
      .get()?.n ?? 0
  );
}

export function hasPaidOrder(offerId: string, pubkey: string, db: Tx = getDb()): boolean {
  return !!db
    .select({ id: schema.orders.id })
    .from(schema.orders)
    .where(and(eq(schema.orders.offerId, offerId), eq(schema.orders.pubkey, pubkey), eq(schema.orders.status, "paid")))
    .get();
}

/** Active / expired member counts for the dashboard. */
export function membershipCounts(offerId: string, validityDays: number, now = Date.now(), db: Tx = getDb()) {
  const rows = db
    .select({
      pubkey: schema.orders.pubkey,
      blockTime: schema.orders.blockTime,
      paidAt: schema.orders.paidAt,
      firstSeenAt: schema.orders.firstSeenAt,
      createdAt: schema.orders.createdAt,
    })
    .from(schema.orders)
    .where(and(eq(schema.orders.offerId, offerId), eq(schema.orders.status, "paid")))
    .all();
  const byKey = new Map<string, number[]>();
  for (const r of rows) byKey.set(r.pubkey, [...(byKey.get(r.pubkey) ?? []), paymentTime(r)]);
  let active = 0;
  let expired = 0;
  for (const times of byKey.values()) {
    const v = computeValidity(times, validityDays);
    if (v.validUntil != null && now < v.validUntil) active++;
    else expired++;
  }
  return { active, expired };
}

/** Public membership status of an order's pass (GET /api/memberships/:orderId). */
export interface MembershipView {
  offerId: string;
  validityDays: number;
  validFrom: number | null;
  validUntil: number | null;
  active: boolean;
  payments: number;
}

export function membershipView(orderId: string, now = Date.now(), db: Tx = getDb()): MembershipView | null {
  if (typeof orderId !== "string" || !/^[0-9a-f]{32}$/.test(orderId)) return null;
  const row = db
    .select({ offerId: schema.orders.offerId, pubkey: schema.orders.pubkey, days: schema.offers.validityDays })
    .from(schema.orders)
    .innerJoin(schema.offers, eq(schema.offers.id, schema.orders.offerId))
    .where(eq(schema.orders.id, orderId))
    .get();
  if (!row || !row.days) return null;
  const v = passValidity(row.offerId, row.pubkey, row.days, db);
  return {
    offerId: row.offerId,
    validityDays: row.days,
    validFrom: v.validFrom,
    validUntil: v.validUntil,
    active: v.validUntil != null && now < v.validUntil,
    payments: v.payments,
  };
}
