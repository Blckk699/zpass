// Stream donations (#36): donor messages, the streamer page and the OBS alert overlay feed.
// A "stream" is a fundraiser offer with an overlayToken. Server-only; message rules are in ./stream-message.
import { and, desc, eq, gt, isNotNull, or, sql } from "drizzle-orm";
import type { DB } from "../db";
import { offers, orders } from "../db/schema";
import { maskProfanity } from "./stream-message";
import { TOLERANCE } from "./payment";

/** #65: the pledge is covered (received ≥ quote within tolerance). Only then does the donor's message go on air. */
const pledgeCovered = sql`${orders.receivedZat} * 1000 >= ${orders.quoteZat} * ${Math.round(TOLERANCE * 1000)}`;

export { DONOR_MESSAGE_MAX_CHARS, maskProfanity, sanitizeDonorMessage } from "./stream-message";

/** A stream is a fundraiser offer that has an overlay token. */
export function loadStreamBySlug(db: DB, slug: string) {
  return db
    .select()
    .from(offers)
    .where(and(eq(offers.slug, slug), eq(offers.type, "fundraiser"), isNotNull(offers.overlayToken)))
    .get();
}

export function loadStreamByOverlayToken(db: DB, token: string) {
  if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token)) return undefined;
  return db.select().from(offers).where(and(eq(offers.overlayToken, token), eq(offers.type, "fundraiser"))).get();
}

export interface StreamAlert {
  /** Opaque id for de-duplication on the overlay (not the order id). */
  key: string;
  amountZat: number;
  /** Already masked; null if there is none or the organizer hid it. */
  message: string | null;
}

export interface OverlayFeed {
  /** Pass back as `after` on the next poll. */
  cursor: string;
  alerts: StreamAlert[];
}

function parseCursor(c: string | null | undefined): { at: number; id: string } | null {
  const m = /^(\d{1,15}):([0-9a-f]{32})$/.exec(c ?? "");
  return m ? { at: Number(m[1]), id: m[2] } : null;
}

/**
 * Overlay feed: paid donations after the cursor, oldest first (at most `limit`). Without a cursor it returns no alerts,
 * only the current cursor, so a freshly opened overlay does not replay old donations.
 * The cursor holds an order id; the overlay URL is secret, so it never reaches the public.
 */
export function overlayFeed(db: DB, offerId: string, after: string | null, limit = 20): OverlayFeed {
  const paidOf = and(eq(orders.offerId, offerId), eq(orders.status, "paid"), isNotNull(orders.paidAt));
  const cur = parseCursor(after);
  if (!cur) {
    const last = db.select({ at: orders.paidAt, id: orders.id }).from(orders).where(paidOf).orderBy(desc(orders.paidAt), desc(orders.id)).get();
    return { cursor: last ? `${last.at}:${last.id}` : `0:${"0".repeat(32)}`, alerts: [] };
  }
  const rows = db
    .select({
      id: orders.id,
      paidAt: orders.paidAt,
      receivedZat: orders.receivedZat,
      quoteZat: orders.quoteZat,
      msg: orders.donorMessage,
      hidden: orders.donorMessageHidden,
    })
    .from(orders)
    .where(and(paidOf, or(gt(orders.paidAt, cur.at), and(eq(orders.paidAt, cur.at), gt(orders.id, cur.id)))))
    .orderBy(orders.paidAt, orders.id)
    .limit(limit)
    .all();
  const last = rows.at(-1);
  return {
    cursor: last ? `${last.paidAt}:${last.id}` : `${cur.at}:${cur.id}`,
    alerts: rows.map((r) => ({
      key: r.id.slice(0, 12),
      amountZat: r.receivedZat,
      // #65: an alert fires for any paid donation (0-conf is fine), but the message only if the pledge was paid in full.
      message: r.msg && !r.hidden && r.receivedZat * 1000 >= r.quoteZat * Math.round(TOLERANCE * 1000) ? maskProfanity(r.msg) : null,
    })),
  };
}

export interface StreamMessageRow {
  amountZat: number;
  message: string;
}

/**
 * Latest visible messages for the public streamer page (anonymous: amount + message only). #65: only donations that
 * covered their pledge and are in a block, so an unconfirmed or dust payment cannot leave a message up for good.
 */
export function recentMessages(db: DB, offerId: string, limit = 10): StreamMessageRow[] {
  return db
    .select({ amountZat: orders.receivedZat, message: orders.donorMessage })
    .from(orders)
    .where(
      and(
        eq(orders.offerId, offerId),
        eq(orders.status, "paid"),
        isNotNull(orders.blockHeight),
        pledgeCovered,
        isNotNull(orders.donorMessage),
        eq(orders.donorMessageHidden, false),
      ),
    )
    .orderBy(desc(orders.paidAt))
    .limit(limit)
    .all()
    .map((r) => ({ amountZat: r.amountZat, message: maskProfanity(r.message ?? "") }));
}
