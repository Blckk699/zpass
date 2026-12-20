// Public fundraiser feed (ticket #8, spec §6.9). Server-only.
// Shows only what a donor needs to verify their own donation: amount, the day (UTC+5) and the start of the pass
// fingerprint. Never exposes addresses, txids, block heights, exact times or pubkeys.
// #65: only donations in a block count (a mempool payment that never confirms cannot inflate the total), and the
// fingerprint is cut to its first 8 hex digits: enough for a donor to find their own line, not a stable public id.
import { and, eq } from "drizzle-orm";
import type { DB } from "../../../db";
import { offers, orders } from "../../../db/schema";
import { fingerprint } from "../../../lib/protocol";

export interface FeedRow {
  amountZat: number;
  /** Calendar day in Kazakhstan time (UTC+5), `YYYY-MM-DD`. */
  day: string;
  fingerprint: string;
}

export interface FundraiserFeed {
  offerId: string;
  goalKzt: number | null;
  raisedZat: number;
  /** Approximate value of raisedZat at the current rate; null if no rate is available. */
  raisedKztApprox: number | null;
  /** KZT per 1 ZEC used for the approximation, or null. */
  rateKzt: number | null;
  count: number;
  donations: FeedRow[];
}

const UTC5_MS = 5 * 60 * 60 * 1000;
/** #65: hex digits of the pass fingerprint shown publicly. */
export const FEED_FINGERPRINT_CHARS = 8;

/** Unix ms → `YYYY-MM-DD` in UTC+5 (Kazakhstan has no DST). */
export function dayUtc5(ms: number): string {
  return new Date(ms + UTC5_MS).toISOString().slice(0, 10);
}

/** Loads the public feed of a fundraiser, or null if the id is not a fundraiser. */
export async function buildFeed(
  db: DB,
  offerId: string,
  opts: { rate?: () => Promise<number> } = {},
): Promise<FundraiserFeed | null> {
  const offer = db
    .select({ id: offers.id, type: offers.type, goalKzt: offers.goalKzt })
    .from(offers)
    .where(eq(offers.id, offerId))
    .get();
  if (!offer || offer.type !== "fundraiser") return null;

  const paid = db
    .select({
      pubkey: orders.pubkey,
      blockHeight: orders.blockHeight,
      receivedZat: orders.receivedZat,
      blockTime: orders.blockTime,
      paidAt: orders.paidAt,
      firstSeenAt: orders.firstSeenAt,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(and(eq(orders.offerId, offerId), eq(orders.status, "paid")))
    .all();

  const donations: FeedRow[] = paid
    .filter((o) => o.receivedZat > 0 && o.blockHeight != null)
    .map((o) => ({
      amountZat: o.receivedZat,
      day: dayUtc5(o.blockTime ?? o.paidAt ?? o.firstSeenAt ?? o.createdAt),
      fingerprint: fingerprint(o.pubkey).slice(0, FEED_FINGERPRINT_CHARS),
    }))
    // Newest day first; inside a day order by fingerprint, so the list does not reveal the exact payment order.
    .sort((a, b) => (a.day === b.day ? a.fingerprint.localeCompare(b.fingerprint) : a.day < b.day ? 1 : -1));

  const raisedZat = donations.reduce((s, d) => s + d.amountZat, 0);
  let rateKzt: number | null = null;
  if (opts.rate) rateKzt = await opts.rate().catch(() => null);
  const raisedKztApprox = rateKzt ? Math.round((raisedZat / 1e8) * rateKzt) : null;

  return { offerId: offer.id, goalKzt: offer.goalKzt, raisedZat, raisedKztApprox, rateKzt, count: donations.length, donations };
}
