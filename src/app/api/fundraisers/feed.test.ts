import { describe, expect, it } from "vitest";
import { orders } from "../../../db/schema";
import { EVENT, FUND, seededDb } from "../../../lib/orders.fixtures";
import { fingerprint } from "../../../lib/protocol";
import { buildFeed, dayUtc5 } from "./feed";

const PK1 = "ab".repeat(32);
const PK2 = "cd".repeat(32);
const PK3 = "ef".repeat(32);

// 2026-12-18 19:30 UTC = 2026-12-19 00:30 UTC+5
const LATE_EVENING_UTC = Date.UTC(2026, 11, 18, 19, 30);
// 2026-12-18 18:59 UTC = 2026-12-18 23:59 UTC+5
const BEFORE_MIDNIGHT_UTC5 = Date.UTC(2026, 11, 18, 18, 59);

let n = 0;
type OrderInsert = typeof orders.$inferInsert;
function order(o: Partial<OrderInsert> & { pubkey: string }): OrderInsert {
  n++;
  return {
    id: `order${n}`,
    offerId: FUND,
    address: `utest1secretaddress${n}`,
    quoteZat: 100_000,
    quoteRateKzt: 150_000,
    quoteExpiresAt: 0,
    amountKzt: 150,
    status: "paid",
    receivedZat: 100_000,
    txid: `deadbeef${n}`.padEnd(64, "0"),
    blockHeight: 4_000_000 + n,
    createdAt: 0,
    ...o,
  };
}

function setup() {
  const db = seededDb();
  db.insert(orders)
    .values([
      order({ pubkey: PK1, receivedZat: 50_000, blockTime: LATE_EVENING_UTC }),
      order({ pubkey: PK2, receivedZat: 70_000, blockTime: null, paidAt: BEFORE_MIDNIGHT_UTC5 }),
      order({ pubkey: PK3, receivedZat: 30_000, status: "seen", blockTime: LATE_EVENING_UTC }),
      order({ pubkey: PK3, receivedZat: 0, status: "awaiting" }),
      order({ pubkey: PK3, receivedZat: 20_000, status: "underpaid" }),
      order({ pubkey: PK3, offerId: EVENT, receivedZat: 999_999 }),
    ])
    .run();
  return db;
}

describe("dayUtc5", () => {
  it("buckets by the calendar day in UTC+5", () => {
    expect(dayUtc5(LATE_EVENING_UTC)).toBe("2026-12-19");
    expect(dayUtc5(BEFORE_MIDNIGHT_UTC5)).toBe("2026-12-18");
    expect(dayUtc5(Date.UTC(2026, 11, 18, 19, 0))).toBe("2026-12-19"); // exactly midnight in Almaty
    expect(dayUtc5(Date.UTC(2026, 0, 1, 0, 0))).toBe("2026-01-01");
  });
});

describe("buildFeed", () => {
  it("lists only paid donations of the fundraiser and totals equal the sum of the feed", async () => {
    const feed = (await buildFeed(setup(), FUND, { rate: async () => 200_000 }))!;
    expect(feed.count).toBe(2);
    expect(feed.donations).toEqual([
      { amountZat: 50_000, day: "2026-12-19", fingerprint: fingerprint(PK1).slice(0, 8) },
      { amountZat: 70_000, day: "2026-12-18", fingerprint: fingerprint(PK2).slice(0, 8) },
    ]);
    expect(feed.raisedZat).toBe(120_000);
    expect(feed.raisedZat).toBe(feed.donations.reduce((s, d) => s + d.amountZat, 0));
    expect(feed.raisedKztApprox).toBe(240); // 0.0012 ZEC × 200 000 ₸
    expect(feed.rateKzt).toBe(200_000);
    expect(feed.goalKzt).toBe(200_000);
  });

  it("orders rows inside one day by fingerprint, not by payment time", async () => {
    const db = seededDb();
    const t = Date.UTC(2026, 11, 19, 6, 0);
    db.insert(orders)
      .values([
        order({ pubkey: PK1, blockTime: t + 3 }),
        order({ pubkey: PK2, blockTime: t + 2 }),
        order({ pubkey: PK3, blockTime: t + 1 }),
      ])
      .run();
    const feed = (await buildFeed(db, FUND))!;
    const fps = feed.donations.map((d) => d.fingerprint);
    expect(fps).toEqual([...fps].sort());
  });

  it("counts only donations in a block (#65)", async () => {
    const db = setup();
    db.insert(orders).values(order({ pubkey: PK3, receivedZat: 5_000_000, blockHeight: null })).run();
    const feed = (await buildFeed(db, FUND))!;
    expect(feed.raisedZat).toBe(120_000);
    expect(feed.count).toBe(2);
  });

  it("returns null for unknown ids and non-fundraisers", async () => {
    const db = setup();
    expect(await buildFeed(db, EVENT)).toBeNull();
    expect(await buildFeed(db, "nope")).toBeNull();
  });

  it("works without a rate", async () => {
    const feed = (await buildFeed(setup(), FUND, { rate: async () => Promise.reject(new Error("down")) }))!;
    expect(feed.raisedKztApprox).toBeNull();
    expect(feed.rateKzt).toBeNull();
    expect(feed.raisedZat).toBe(120_000);
  });

  it("never exposes addresses, txids, block heights, exact times, order ids or pubkeys", async () => {
    const feed = (await buildFeed(setup(), FUND))!;
    const json = JSON.stringify(feed);
    for (const secret of ["utest1secretaddress", "deadbeef", PK1, PK2, "order", String(LATE_EVENING_UTC), "4000001"]) {
      expect(json).not.toContain(secret);
    }
    for (const row of feed.donations) expect(Object.keys(row).sort()).toEqual(["amountZat", "day", "fingerprint"]);
    expect(Object.keys(feed).sort()).toEqual(
      ["count", "donations", "goalKzt", "offerId", "raisedKztApprox", "raisedZat", "rateKzt"].sort(),
    );
  });
});
