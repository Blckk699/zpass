// Demo activity for the seeded offers, so the public demo pages are not empty: fundraiser donations and two
// described spends, stream messages, and paid meetup passes (one already used at the door).
//
// Every row is marked as seed data and can never be mistaken for a chain payment:
//   - order/spend txids start with "seed-demo-", order addresses with "seed-demo:" (not a Zcash address);
//   - pass pubkeys are hashes, not curve points made from a private key, so nobody can ever present these passes;
//   - donor messages and spend labels start with "Demo:".
// Rows have deterministic ids and are inserted only if missing, so re-running never duplicates or rewrites them
// (amounts and dates stay as first seeded). The payment sync leaves them alone: it never downgrades a paid order
// and only writes spends it finds in the wallet (real txids).
import { createHash } from "node:crypto";
import { eq, like } from "drizzle-orm";
import type { DB } from "../db";
import { checkins, offers, orders, spends } from "../db/schema";

const DAY = 24 * 60 * 60_000;
const HOUR = 60 * 60_000;
export const SEED_TXID_PREFIX = "seed-demo-";
export const SEED_ADDRESS_PREFIX = "seed-demo:";

const hash = (s: string) => createHash("sha256").update(`zpass-seed-demo|${s}`).digest("hex");

interface SeedOrder {
  slug: string;
  key: string;
  kzt: number;
  /** How long before the seed run the payment happened. */
  agoMs: number;
  message?: string;
  checkedIn?: boolean;
}

const ORDERS: SeedOrder[] = [
  { slug: "demo-fundraiser", key: "fund-1", kzt: 20_000, agoMs: 6 * DAY + 3 * HOUR },
  { slug: "demo-fundraiser", key: "fund-2", kzt: 5_000, agoMs: 5 * DAY + 7 * HOUR },
  { slug: "demo-fundraiser", key: "fund-3", kzt: 10_000, agoMs: 4 * DAY + 1 * HOUR },
  { slug: "demo-fundraiser", key: "fund-4", kzt: 2_500, agoMs: 2 * DAY + 9 * HOUR },
  { slug: "demo-fundraiser", key: "fund-5", kzt: 15_000, agoMs: 1 * DAY + 4 * HOUR },
  { slug: "demo-fundraiser", key: "fund-6", kzt: 1_000, agoMs: 5 * HOUR },
  { slug: "demo-stream", key: "stream-1", kzt: 1_000, agoMs: 3 * DAY, message: "Demo: great stream, thank you!" },
  { slug: "demo-stream", key: "stream-2", kzt: 500, agoMs: 2 * DAY + 2 * HOUR, message: "Demo: привет из Алматы" },
  { slug: "demo-stream", key: "stream-3", kzt: 5_000, agoMs: 1 * DAY + 6 * HOUR, message: "Demo: can you explain viewing keys next time?" },
  { slug: "demo-stream", key: "stream-4", kzt: 2_000, agoMs: 20 * HOUR, message: "Demo: сәлем! Shielded by default." },
  { slug: "demo-stream", key: "stream-5", kzt: 1_500, agoMs: 3 * HOUR, message: "Demo: this alert came from a memo" },
  { slug: "demo-meetup", key: "meetup-1", kzt: 5_000, agoMs: 3 * DAY + 5 * HOUR, checkedIn: true },
  { slug: "demo-meetup", key: "meetup-2", kzt: 5_000, agoMs: 2 * DAY + 1 * HOUR },
  { slug: "demo-meetup", key: "meetup-3", kzt: 5_000, agoMs: 8 * HOUR },
];

const SPENDS = [
  { key: "spend-1", kzt: 12_000, agoMs: 3 * DAY + 2 * HOUR, label: "Demo: Kazakh translation of the wallet guide" },
  { key: "spend-2", kzt: 8_000, agoMs: 1 * DAY + 1 * HOUR, label: "Demo: room rent for the privacy workshop" },
];

const toZat = (kzt: number, rateKzt: number) => Math.round(((kzt / rateKzt) * 1e8) / 1000) * 1000;

export interface SeedActivityResult {
  ordersInserted: number;
  spendsInserted: number;
  checkinsInserted: number;
}

/** Inserts the demo activity that is still missing. `rateKzt` (KZT per ZEC) converts the tenge amounts once. */
export function seedDemoActivity(db: DB, organizerId: string, opts: { now: number; rateKzt: number }): SeedActivityResult {
  const { now, rateKzt } = opts;
  const res: SeedActivityResult = { ordersInserted: 0, spendsInserted: 0, checkinsInserted: 0 };
  const offerId = (slug: string) => db.select({ id: offers.id }).from(offers).where(eq(offers.slug, slug)).get()?.id;

  for (const o of ORDERS) {
    const oid = offerId(o.slug);
    if (!oid) continue;
    const id = hash(`order|${o.key}`).slice(0, 32);
    if (!db.select({ id: orders.id }).from(orders).where(eq(orders.id, id)).get()) {
      const at = now - o.agoMs;
      const zat = toZat(o.kzt, rateKzt);
      db.insert(orders)
        .values({
          id,
          offerId: oid,
          pubkey: hash(`pubkey|${o.key}`),
          address: `${SEED_ADDRESS_PREFIX}${id}`,
          quoteZat: zat,
          quoteRateKzt: rateKzt,
          quoteExpiresAt: at + 20 * 60_000,
          amountKzt: o.kzt,
          status: "paid",
          receivedZat: zat,
          txid: `${SEED_TXID_PREFIX}${hash(`txid|${o.key}`).slice(0, 54)}`,
          blockTime: at,
          memoPubkeyMatch: true,
          firstSeenAt: at,
          paidAt: at,
          donorMessage: o.message ?? null,
          createdAt: at - 2 * 60_000,
        })
        .run();
      res.ordersInserted++;
    }
    if (o.checkedIn && !db.select().from(checkins).where(eq(checkins.orderId, id)).get()) {
      db.insert(checkins).values({ orderId: id, checkedAt: now - o.agoMs + HOUR }).run();
      res.checkinsInserted++;
    }
  }

  const fundId = offerId("demo-fundraiser");
  if (fundId) {
    for (const s of SPENDS) {
      const txid = `${SEED_TXID_PREFIX}${hash(`txid|${s.key}`).slice(0, 54)}`;
      if (db.select({ txid: spends.txid }).from(spends).where(eq(spends.txid, txid)).get()) continue;
      const at = now - s.agoMs;
      db.insert(spends)
        .values({ organizerId, txid, outindex: 0, amountZat: toZat(s.kzt, rateKzt), blockHeight: 1, blockTime: at, offerId: fundId, label: s.label, createdAt: at })
        .run();
      res.spendsInserted++;
    }
  }
  return res;
}

/** How many seeded orders exist (for logs and tests). */
export function countSeedOrders(db: DB): number {
  return db.select({ id: orders.id }).from(orders).where(like(orders.txid, `${SEED_TXID_PREFIX}%`)).all().length;
}

const UTC5 = 5 * HOUR;

/**
 * A demo start time: 19:00 Astana time (UTC+5), `days` days after today. An existing time is kept while it is still
 * at least a day ahead and on the 19:00 mark, so re-seeding does not move the date.
 */
export function demoStart(now: number, days: number, existing?: number | null): number {
  if (existing != null && existing > now + DAY && (existing + UTC5) % DAY === 19 * HOUR) return existing;
  const localMidnight = Math.floor((now + UTC5) / DAY) * DAY;
  return localMidnight + days * DAY + 19 * HOUR - UTC5;
}
