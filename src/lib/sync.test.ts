import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { orders, spends, syncState } from "../db/schema";
import { createOrder } from "./orders";
import { COURSE, EVENT, FUND, ORG, seededDb } from "./orders.fixtures";
import { encodeMemo } from "./protocol";
import { syncAll, syncIfStale, syncOrganizer, type ZTxFull } from "./sync";

const PK = "ab".repeat(32);
const OTHER = "cd".repeat(32);
const T0 = 1_000_000_000_000; // order creation time (ms)
const MIN = 60_000;

function setup() {
  const db = seededDb();
  let n = 0;
  let txs: ZTxFull[] = [];
  let listCalls = 0;
  const zecd = {
    newAddress: async () => `utest1addr${++n}`,
    listTx: async (wallet: string) => {
      expect(wallet).toBe("org-w");
      listCalls++;
      return txs;
    },
  };
  let rate = 150000;
  let now = T0;
  const deps = { db, zecd, rate: async () => rate, now: () => now };
  return {
    db,
    deps,
    set: (t: ZTxFull[]) => (txs = t),
    setRate: (r: number) => (rate = r),
    at: (ms: number) => (now = ms),
    calls: () => listCalls,
    order: (id: string) => db.select().from(orders).where(eq(orders.id, id)).get()!,
    create: (offerId: string, amountKzt?: number) => createOrder({ offerId, pubkey: PK, amountKzt }, deps),
  };
}

const rx = (address: string, amountZat: number, confirmations: number, extra: Partial<ZTxFull> = {}): ZTxFull => ({
  txid: "tx1",
  outindex: 0,
  category: "receive",
  address,
  amountZat,
  confirmations,
  time: T0 / 1000 + 60,
  ...extra,
});

describe("syncOrganizer", () => {
  it("moves an order awaiting → seen → paid and records memo match, txid and block", async () => {
    const s = setup();
    const o = await s.create(EVENT);
    await syncOrganizer(ORG, s.deps);
    expect(s.order(o.orderId).status).toBe("awaiting");

    s.set([rx(o.address, o.quoteZat, 0, { memoStr: encodeMemo(PK) })]);
    s.at(T0 + MIN + 5000);
    await syncOrganizer(ORG, s.deps);
    let r = s.order(o.orderId);
    expect(r.status).toBe("seen");
    expect(r.receivedZat).toBe(o.quoteZat);
    expect(r.memoPubkeyMatch).toBe(true);
    expect(r.txid).toBe("tx1");
    expect(r.firstSeenAt).toBe(T0 + 60_000);
    expect(r.paidAt).toBeNull();

    s.at(T0 + 2 * MIN);
    s.set([rx(o.address, o.quoteZat, 1, { memoStr: encodeMemo(PK) + "\0\0", blockheight: 123, blocktime: T0 / 1000 + 90 })]);
    await syncOrganizer(ORG, s.deps);
    r = s.order(o.orderId);
    expect(r.status).toBe("paid");
    expect(r.blockHeight).toBe(123);
    expect(r.blockTime).toBe(T0 + 90_000);
    expect(r.paidAt).toBe(T0 + 2 * MIN);
    expect(s.db.select().from(syncState).get()).toMatchObject({ organizerId: ORG, lastSyncAt: T0 + 2 * MIN, lastError: null });
  });

  it("matches a payment without memo by address (memoPubkeyMatch stays null)", async () => {
    const s = setup();
    const o = await s.create(COURSE);
    s.set([rx(o.address, o.quoteZat, 3)]);
    await syncOrganizer(ORG, s.deps);
    expect(s.order(o.orderId)).toMatchObject({ status: "paid", memoPubkeyMatch: null });
  });

  it("flags a memo with another key but still pays by address; hex-only memos are decoded", async () => {
    const s = setup();
    const o = await s.create(COURSE);
    s.set([rx(o.address, o.quoteZat, 1, { memo: Buffer.from(encodeMemo(OTHER)).toString("hex") })]);
    await syncOrganizer(ORG, s.deps);
    expect(s.order(o.orderId)).toMatchObject({ status: "paid", memoPubkeyMatch: false });
  });

  it("underpaid becomes paid when a second output covers the rest; duplicates are counted once", async () => {
    const s = setup();
    const o = await s.create(EVENT);
    const half = Math.floor(o.quoteZat / 2);
    const first = rx(o.address, half, 2);
    s.set([first, { ...first }]);
    await syncOrganizer(ORG, s.deps);
    expect(s.order(o.orderId)).toMatchObject({ status: "underpaid", receivedZat: half });

    s.set([first, rx(o.address, o.quoteZat - half, 0, { txid: "tx2" })]);
    await syncOrganizer(ORG, s.deps);
    expect(s.order(o.orderId).status).toBe("seen"); // the top-up is still in the mempool

    s.set([first, rx(o.address, o.quoteZat - half, 1, { txid: "tx2" })]);
    await syncOrganizer(ORG, s.deps);
    expect(s.order(o.orderId)).toMatchObject({ status: "paid", receivedZat: o.quoteZat, txid: "tx1" });
  });

  it("re-quotes a late payment once and keeps that price for its window (#65)", async () => {
    const s = setup();
    const o = await s.create(EVENT);
    const late = T0 / 1000 + 35 * 60; // after the 20-min expiry and the 10-min grace
    s.set([rx(o.address, o.quoteZat, 1, { time: late })]);
    s.at(T0 + 36 * MIN);
    s.setRate(100000); // ZEC got cheaper: the old amount no longer covers 5000 ₸
    await syncOrganizer(ORG, s.deps);
    const requoted = s.order(o.orderId);
    expect(requoted.status).toBe("underpaid");
    expect(requoted.quoteRateKzt).toBe(100000);
    expect(requoted.quoteExpiresAt).toBe(T0 + 56 * MIN);

    s.setRate(200000); // a rate spike inside the window changes nothing: the price is locked
    await syncOrganizer(ORG, s.deps);
    expect(s.order(o.orderId)).toMatchObject({ status: "underpaid", quoteRateKzt: 100000 });

    s.at(T0 + 67 * MIN); // window + grace over: one more re-quote, at the new rate, which the amount covers
    await syncOrganizer(ORG, s.deps);
    expect(s.order(o.orderId).status).toBe("paid");

    s.setRate(1); // paid never goes back
    await syncOrganizer(ORG, s.deps);
    expect(s.order(o.orderId).status).toBe("paid");
  });

  it("a dust payment inside the window does not lock the old price (#65)", async () => {
    const s = setup();
    const o = await s.create(EVENT);
    s.set([rx(o.address, 1, 1, { time: T0 / 1000 + 60, txid: "dust" }), rx(o.address, o.quoteZat - 1, 1, { time: T0 / 1000 + 40 * 60, txid: "rest" })]);
    s.at(T0 + 41 * MIN);
    s.setRate(100000); // ZEC fell: the old quote is no longer enough
    await syncOrganizer(ORG, s.deps);
    expect(s.order(o.orderId)).toMatchObject({ status: "underpaid", quoteRateKzt: 100000 });
  });

  it("never re-quotes after the hard deadline (#65)", async () => {
    const s = setup();
    const o = await s.create(EVENT);
    s.set([rx(o.address, Math.floor(o.quoteZat / 2), 1, { time: T0 / 1000 + 25 * 60 * 60 })]);
    s.at(T0 + 25 * 60 * MIN);
    await syncOrganizer(ORG, s.deps);
    expect(s.order(o.orderId)).toMatchObject({ status: "underpaid", quoteExpiresAt: o.expiresAt });
  });

  it("fundraisers are paid with any amount; change outputs and other addresses are ignored", async () => {
    const s = setup();
    const f = await s.create(FUND, 1000);
    const c = await s.create(COURSE);
    s.set([
      rx(f.address, 5, 1),
      rx(c.address, c.quoteZat, 1, { txid: "tx9", change: true }),
      rx("utest1someoneelse", 999999, 1, { txid: "tx8" }),
    ]);
    await syncOrganizer(ORG, s.deps);
    expect(s.order(f.orderId)).toMatchObject({ status: "paid", receivedZat: 5 });
    expect(s.order(c.orderId)).toMatchObject({ status: "awaiting", receivedZat: 0 });
  });

  it("drops back to awaiting if a mempool payment disappears", async () => {
    const s = setup();
    const o = await s.create(EVENT);
    s.set([rx(o.address, o.quoteZat, 0)]);
    await syncOrganizer(ORG, s.deps);
    s.set([]);
    await syncOrganizer(ORG, s.deps);
    expect(s.order(o.orderId)).toMatchObject({ status: "awaiting", receivedZat: 0, txid: null, firstSeenAt: null });
  });

  it("upserts outgoing sends into spends without touching labels", async () => {
    const s = setup();
    const send: ZTxFull = { txid: "out1", outindex: 0, category: "send", amountZat: -70000, confirmations: 0, address: "utest1x" };
    s.set([send, { ...send, txid: "chg", change: true }]);
    await syncOrganizer(ORG, s.deps);
    s.db.update(spends).set({ label: "Venue", offerId: FUND }).run();
    s.set([{ ...send, confirmations: 2, blockheight: 77, blocktime: 1700000000 }]);
    await syncOrganizer(ORG, s.deps);
    expect(s.db.select().from(spends).all()).toEqual([
      expect.objectContaining({ txid: "out1", amountZat: 70000, blockHeight: 77, blockTime: 1700000000000, label: "Venue", offerId: FUND }),
    ]);
  });
});

describe("syncAll / syncIfStale", () => {
  it("records errors per organizer and keeps going", async () => {
    const s = setup();
    const deps = { ...s.deps, zecd: { listTx: async () => Promise.reject(new Error("zecd down")) } };
    const r = await syncAll(deps);
    expect(r.errors).toEqual([{ organizerId: ORG, error: "zecd down" }]);
    expect(s.db.select().from(syncState).get()?.lastError).toBe("zecd down");
  });

  it("syncs lazily only when the last sync is older than maxAge", async () => {
    const s = setup();
    await syncIfStale(ORG, 5000, s.deps);
    expect(s.calls()).toBe(1);
    s.at(T0 + 3000);
    await syncIfStale(ORG, 5000, s.deps);
    expect(s.calls()).toBe(1);
    s.at(T0 + 6000);
    await syncIfStale(ORG, 5000, s.deps);
    expect(s.calls()).toBe(2);
  });
});
