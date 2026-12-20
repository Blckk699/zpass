// Event domain logic (ticket #6). Server-only: offer creation, seats left, checker-screen stats.
// The check-in itself (challenges, single use) lives in src/lib/challenges.ts (#4).
import { createHash, timingSafeEqual } from "node:crypto";
import { and, count, eq, gt } from "drizzle-orm";
import { getDb, schema, type DB } from "../../../db";
import { newId, newSecret, slugify } from "../../../lib/ids";
import { paidCount, reservedCount } from "../../../lib/orders";
import { DAY_MS, memberCount, membershipCounts, parseValidityDays } from "../../../lib/membership";

export const LIMITS = {
  titleMax: 120,
  descriptionMax: 5000,
  priceMax: 10_000_000, // ₸
  capacityMax: 100_000,
} as const;

/** Events may be created up to a day in the past (late setup at the door), and at most two years ahead. */
const PAST_GRACE_MS = 24 * 60 * 60_000;
const FUTURE_MAX_MS = 2 * 365 * 24 * 60 * 60_000;

export type EventField = "title" | "description" | "price" | "capacity" | "startsAt" | "validityDays";
export type FieldError = "required" | "tooLong" | "notInteger" | "tooSmall" | "tooLarge" | "invalidDate" | "past";

export interface EventInput {
  title: string;
  description: string;
  priceKzt: number;
  capacity: number;
  startsAt: number;
  /** Memberships (#41): passes valid this many days from payment; null = one-off ticket. */
  validityDays?: number | null;
}

export type ParseResult =
  | { ok: true; value: EventInput }
  | { ok: false; errors: Partial<Record<EventField, FieldError>> };

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function int(v: unknown, min: number, max: number): number | FieldError {
  const s = str(v).replace(/[\s\u00a0\u202f]/g, "");
  if (!s) return "required";
  if (!/^\d+$/.test(s)) return "notInteger";
  const n = Number(s);
  if (n < min) return "tooSmall";
  if (n > max) return "tooLarge";
  return n;
}

/**
 * Validate the "new event" form. `startsAt` is unix ms (the browser converts its local date/time,
 * so the organizer's time zone is respected).
 */
export function parseEventInput(raw: Record<string, unknown>, now = Date.now()): ParseResult {
  const errors: Partial<Record<EventField, FieldError>> = {};
  const title = str(raw.title).replace(/\s+/g, " ");
  if (!title) errors.title = "required";
  else if (title.length > LIMITS.titleMax) errors.title = "tooLong";

  const description = str(raw.description).replace(/\r\n/g, "\n");
  if (description.length > LIMITS.descriptionMax) errors.description = "tooLong";

  const price = int(raw.price, 1, LIMITS.priceMax);
  if (typeof price !== "number") errors.price = price;
  const capacity = int(raw.capacity, 1, LIMITS.capacityMax);
  if (typeof capacity !== "number") errors.capacity = capacity;

  const s = str(raw.startsAt);
  const startsAt = /^\d{10,16}$/.test(s) ? Number(s) : NaN;
  if (!s) errors.startsAt = "required";
  else if (!Number.isFinite(startsAt)) errors.startsAt = "invalidDate";
  else if (startsAt < now - PAST_GRACE_MS) errors.startsAt = "past";
  else if (startsAt > now + FUTURE_MAX_MS) errors.startsAt = "tooLarge";

  const validityDays = parseValidityDays(raw.validityDays);
  if (validityDays === "invalid") errors.validityDays = "notInteger";

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      title,
      description,
      priceKzt: price as number,
      capacity: capacity as number,
      startsAt,
      ...(typeof validityDays === "number" ? { validityDays } : {}),
    },
  };
}

export interface CreatedEvent {
  id: string;
  slug: string;
  checkerToken: string;
}

export function createEvent(organizerId: string, input: EventInput, opts: { db?: DB; now?: number } = {}): CreatedEvent {
  const db = opts.db ?? getDb();
  const now = opts.now ?? Date.now();
  const created = { id: newId(), slug: slugify(input.title), checkerToken: newSecret() };
  db.insert(schema.offers)
    .values({
      id: created.id,
      organizerId,
      type: "event",
      slug: created.slug,
      title: input.title,
      descriptionMd: input.description,
      priceKzt: input.priceKzt,
      capacity: input.capacity,
      startsAt: input.startsAt,
      checkerToken: created.checkerToken,
      validityDays: input.validityDays ?? null,
      createdAt: now,
    })
    .run();
  return created;
}

/** Event owned by this organizer (for the "links" page), or null. Includes the checker token. */
export function getOwnedEvent(organizerId: string, offerId: string, opts: { db?: DB } = {}) {
  const db = opts.db ?? getDb();
  const row = db
    .select({
      id: schema.offers.id,
      slug: schema.offers.slug,
      title: schema.offers.title,
      checkerToken: schema.offers.checkerToken,
      capacity: schema.offers.capacity,
      startsAt: schema.offers.startsAt,
    })
    .from(schema.offers)
    .where(and(eq(schema.offers.id, offerId), eq(schema.offers.organizerId, organizerId), eq(schema.offers.type, "event")))
    .get();
  return row ?? null;
}

/** Seats left for sale: capacity − paid orders (never negative). null = unlimited. */
export function seatsLeft(
  offer: { id: string; capacity: number | null; validityDays?: number | null },
  opts: { db?: DB; now?: number } = {},
): number | null {
  if (offer.capacity == null) return null;
  const db = opts.db ?? getDb();
  const days = offer.validityDays !== undefined ? offer.validityDays : db.select({ d: schema.offers.validityDays }).from(schema.offers).where(eq(schema.offers.id, offer.id)).get()?.d;
  // #65: reserved seats (paid + live quotes) count, so the page says "sold out" exactly when buying would fail.
  return Math.max(0, offer.capacity - reservedCount(db, { id: offer.id, validityDays: days ?? null }, opts.now ?? Date.now()));
}

function sameSecret(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export interface CheckerStats {
  title: string;
  startsAt: number | null;
  capacity: number | null;
  sold: number;
  admitted: number;
  /** Memberships (#41): multi-entry door; `admitted` counts entries of the last 24 h. */
  membership?: { validityDays: number; active: number; expired: number };
}

export type StatsResult = { ok: true; stats: CheckerStats } | { ok: false; error: "unknown_offer" | "forbidden" };

/** Counter for the door screen. Authenticated by the event's checker token (same secret as check-in). */
export function checkerStats(offerId: string, token: unknown, opts: { db?: DB } = {}): StatsResult {
  const db = opts.db ?? getDb();
  const offer = db.select().from(schema.offers).where(eq(schema.offers.id, offerId)).get();
  if (!offer || offer.type !== "event") return { ok: false, error: "unknown_offer" };
  if (!offer.checkerToken || typeof token !== "string" || !token || !sameSecret(token, offer.checkerToken))
    return { ok: false, error: "forbidden" };
  if (offer.validityDays) {
    const entries =
      db
        .select({ n: count() })
        .from(schema.membershipEntries)
        .where(and(eq(schema.membershipEntries.offerId, offerId), gt(schema.membershipEntries.checkedAt, Date.now() - DAY_MS)))
        .get()?.n ?? 0;
    return {
      ok: true,
      stats: {
        title: offer.title,
        startsAt: offer.startsAt,
        capacity: offer.capacity,
        sold: memberCount(offerId, db),
        admitted: entries,
        membership: { validityDays: offer.validityDays, ...membershipCounts(offerId, offer.validityDays, Date.now(), db) },
      },
    };
  }
  const [row] = db
    .select({ n: count() })
    .from(schema.checkins)
    .innerJoin(schema.orders, eq(schema.orders.id, schema.checkins.orderId))
    .where(eq(schema.orders.offerId, offerId))
    .all();
  return {
    ok: true,
    stats: {
      title: offer.title,
      startsAt: offer.startsAt,
      capacity: offer.capacity,
      sold: paidCount(db, offerId),
      admitted: row?.n ?? 0,
    },
  };
}

/**
 * #64: replace an event's door-check token. The old door link stops working at once (challenge creation and stats
 * compare against the stored token). Returns the new token, or null if the event is not this organizer's.
 */
export function rotateCheckerToken(organizerId: string, offerId: string, opts: { db?: DB } = {}): string | null {
  const db = opts.db ?? getDb();
  if (!getOwnedEvent(organizerId, offerId, { db })) return null;
  const token = newSecret();
  db.update(schema.offers).set({ checkerToken: token }).where(and(eq(schema.offers.id, offerId), eq(schema.offers.organizerId, organizerId))).run();
  return token;
}

