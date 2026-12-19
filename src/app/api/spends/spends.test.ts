import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { offers, orders, organizers, spends } from "../../../db/schema";
import { applyTransactions, type ZTxFull } from "../../../lib/sync";
import { EVENT, FUND, ORG, seededDb } from "../../../lib/orders.fixtures";
import {
  fundraiserSpends,
  fundraiserTotals,
  organizerSpends,
  parseSpendUpdate,
  SpendError,
  unattachedSummary,
  updateSpend,
} from "./spends";

const OTHER_ORG = "org2";
const OTHER_FUND = "9".repeat(32);
const tx = (c: string) => c.repeat(64);

function setup() {
  const db = seededDb();
  db.insert(organizers)
    .values({ id: OTHER_ORG, profileName: "Other", ufvk: "uviewtest1y", birthday: 1, zecdWallet: "org-x", createdAt: 0 })
    .run();
  db.insert(offers)
    .values({ id: OTHER_FUND, organizerId: OTHER_ORG, type: "fundraiser", slug: "fx", title: "Other fund", createdAt: 0 })
    .run();
  let n = 0;
  const donation = (offerId: string, receivedZat: number, status: "paid" | "seen" | "underpaid" = "paid") =>
    db.insert(orders)
      .values({
        id: `o${++n}`, offerId, pubkey: "ab".repeat(32), address: `utest1a${n}`, quoteZat: receivedZat, quoteRateKzt: 150000,
        quoteExpiresAt: 0, amountKzt: 1000, status, receivedZat, createdAt: 0,
      })
      .run();
  const spend = (organizerId: string, txid: string, amountZat: number, extra: Partial<typeof spends.$inferInsert> = {}) =>
    db.insert(spends).values({ organizerId, txid, outindex: 0, amountZat, createdAt: 1000, ...extra }).run();
  return { db, donation, spend };
}

describe("fundraiserTotals", () => {
  it("raised counts only paid donations of this fundraiser; spent only attached spends", () => {
    const s = setup();
    s.donation(FUND, 300_000);
    s.donation(FUND, 200_000);
    s.donation(FUND, 999_999, "seen"); // not confirmed yet
    s.donation(FUND, 50_000, "underpaid");
    s.donation(EVENT, 777_777); // another offer
    s.spend(ORG, tx("a"), 120_000, { offerId: FUND });
    s.spend(ORG, tx("b"), 30_000, { offerId: FUND, label: "venue" });
    s.spend(ORG, tx("c"), 10_000); // unattached
    expect(fundraiserTotals(s.db, FUND)).toEqual({ raisedZat: 500_000, spentZat: 150_000, remainingZat: 350_000 });
  });

  it("is all zeros for an empty fundraiser and can go negative when overspent", () => {
    const s = setup();
    expect(fundraiserTotals(s.db, FUND)).toEqual({ raisedZat: 0, spentZat: 0, remainingZat: 0 });
    s.donation(FUND, 100);
    s.spend(ORG, tx("a"), 250, { offerId: FUND });
    expect(fundraiserTotals(s.db, FUND).remainingZat).toBe(-150);
  });
});

describe("spend lists", () => {
  it("public list: attached spends newest first, block time preferred, unlabelled kept as null", () => {
    const s = setup();
    s.spend(ORG, tx("a"), 1, { offerId: FUND, blockTime: 5000, blockHeight: 10, label: "rent" });
    s.spend(ORG, tx("b"), 2, { offerId: FUND, createdAt: 9000 }); // mempool: no block yet
    s.spend(ORG, tx("c"), 3);
    const list = fundraiserSpends(s.db, FUND);
    expect(list.map((x) => x.amountZat)).toEqual([2, 1]);
    expect(list[0]).toMatchObject({ at: 9000, confirmed: false, label: null });
    expect(list[1]).toMatchObject({ at: 5000, confirmed: true, label: "rent" });
    expect(Object.keys(list[0])).not.toContain("organizerId");
  });

  it("unattached summary and organizer list are scoped to one organizer", () => {
    const s = setup();
    s.spend(ORG, tx("a"), 10);
    s.spend(ORG, tx("b"), 20);
    s.spend(ORG, tx("c"), 40, { offerId: FUND });
    s.spend(OTHER_ORG, tx("d"), 1000);
    expect(unattachedSummary(s.db, ORG)).toEqual({ count: 2, amountZat: 30 });
    expect(organizerSpends(s.db, ORG).map((x) => x.txid).sort()).toEqual([tx("a"), tx("b"), tx("c")]);
  });
});

describe("parseSpendUpdate", () => {
  it("normalizes whitespace, drops control chars, empty → null", () => {
    expect(parseSpendUpdate({ offerId: FUND, label: "  venue\n\trent  " })).toEqual({ offerId: FUND, label: "venue rent" });
    expect(parseSpendUpdate({ offerId: "", label: "   " })).toEqual({ offerId: null, label: null });
    expect(parseSpendUpdate({})).toEqual({ offerId: null, label: null });
  });

  it("accepts exactly 140 characters (counting emoji as one) and rejects 141", () => {
    expect(parseSpendUpdate({ label: "я".repeat(140) }).label).toHaveLength(140);
    expect(parseSpendUpdate({ label: "🎉".repeat(140) }).label).toBe("🎉".repeat(140));
    expect(() => parseSpendUpdate({ label: "x".repeat(141) })).toThrow(SpendError);
  });

  it("rejects non-objects and wrong types", () => {
    for (const bad of [null, "x", 1, { label: 5 }, { offerId: 3 }]) {
      expect(() => parseSpendUpdate(bad)).toThrow(SpendError);
    }
  });
});

describe("updateSpend authorization", () => {
  it("lets the owner attach and label a spend, and detach it again", () => {
    const s = setup();
    s.spend(ORG, tx("a"), 10);
    const r = updateSpend(s.db, ORG, tx("a"), 0, { offerId: FUND, label: "rent" });
    expect(r).toMatchObject({ offerId: FUND, label: "rent" });
    expect(fundraiserSpends(s.db, FUND)).toHaveLength(1);
    updateSpend(s.db, ORG, tx("a"), 0, { offerId: null, label: null });
    expect(fundraiserSpends(s.db, FUND)).toHaveLength(0);
  });

  it("another organizer's spend is not_found", () => {
    const s = setup();
    s.spend(OTHER_ORG, tx("d"), 10);
    expect(() => updateSpend(s.db, ORG, tx("d"), 0, { offerId: null, label: "mine" })).toThrow(
      expect.objectContaining({ code: "not_found", status: 404 }),
    );
    expect(s.db.select().from(spends).where(eq(spends.txid, tx("d"))).get()?.label).toBeNull();
  });

  it("cannot attach to a foreign fundraiser or to a non-fundraiser offer", () => {
    const s = setup();
    s.spend(ORG, tx("a"), 10);
    for (const offerId of [OTHER_FUND, EVENT, "nope"]) {
      expect(() => updateSpend(s.db, ORG, tx("a"), 0, { offerId, label: null })).toThrow(
        expect.objectContaining({ code: "bad_offer" }),
      );
    }
  });
});

describe("labels survive worker re-sync", () => {
  it("applyTransactions upserts amounts/blocks but keeps offer attribution and label; change is not a spend", async () => {
    const s = setup();
    const send = (extra: Partial<ZTxFull> = {}): ZTxFull => ({
      txid: tx("a"), outindex: 0, category: "send", amountZat: -12_345, confirmations: 0, ...extra,
    });
    const opts = { now: 1000, rate: async () => 150000 };
    await applyTransactions(s.db, ORG, [send(), send({ txid: tx("b"), change: true })], opts);
    updateSpend(s.db, ORG, tx("a"), 0, { offerId: FUND, label: "rent" });
    await applyTransactions(s.db, ORG, [send({ confirmations: 1, blockheight: 42, blocktime: 7 })], opts);
    const rows = organizerSpends(s.db, ORG);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ amountZat: 12_345, offerId: FUND, label: "rent", confirmed: true, at: 7000 });
  });
});
