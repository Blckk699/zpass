import { describe, expect, it } from "vitest";
import { openDb } from "../db";
import { checkins, offers, orders, organizers, spends } from "../db/schema";
import { countSeedOrders, demoStart, seedDemoActivity, SEED_ADDRESS_PREFIX, SEED_TXID_PREFIX } from "./demo-seed";

const NOW = Date.UTC(2026, 11, 20, 8, 0, 0); // 13:00 in Astana

function setup() {
  const db = openDb(":memory:");
  db.insert(organizers).values({ id: "org", profileName: "Demo", ufvk: "uview-test", birthday: 1, zecdWallet: "org-demo", createdAt: NOW }).run();
  for (const [slug, type] of [["demo-meetup", "event"], ["demo-fundraiser", "fundraiser"], ["demo-stream", "fundraiser"]] as const) {
    db.insert(offers).values({ id: `id-${slug}`, organizerId: "org", type, slug, title: slug, createdAt: NOW }).run();
  }
  return db;
}

describe("seedDemoActivity", () => {
  it("inserts marked rows once and never duplicates or rewrites them", () => {
    const db = setup();
    const first = seedDemoActivity(db, "org", { now: NOW, rateKzt: 20_000 });
    expect(first).toEqual({ ordersInserted: 14, spendsInserted: 2, checkinsInserted: 1 });
    const before = db.select().from(orders).all();

    const again = seedDemoActivity(db, "org", { now: NOW + 3 * 86_400_000, rateKzt: 99_999 });
    expect(again).toEqual({ ordersInserted: 0, spendsInserted: 0, checkinsInserted: 0 });
    expect(db.select().from(orders).all()).toEqual(before);
    expect(db.select().from(spends).all()).toHaveLength(2);
    expect(db.select().from(checkins).all()).toHaveLength(1);
    expect(countSeedOrders(db)).toBe(14);
  });

  it("marks every row as seed data and keeps spends below what was raised", () => {
    const db = setup();
    seedDemoActivity(db, "org", { now: NOW, rateKzt: 20_000 });
    const all = db.select().from(orders).all();
    for (const o of all) {
      expect(o.status).toBe("paid");
      expect(o.txid?.startsWith(SEED_TXID_PREFIX)).toBe(true);
      expect(o.address.startsWith(SEED_ADDRESS_PREFIX)).toBe(true);
      expect(o.pubkey).toMatch(/^[0-9a-f]{64}$/);
      expect(o.id).toMatch(/^[0-9a-f]{32}$/);
      expect(o.paidAt).toBeLessThan(NOW);
      if (o.donorMessage) expect(o.donorMessage.startsWith("Demo:")).toBe(true);
    }
    const raised = all.filter((o) => o.offerId === "id-demo-fundraiser").reduce((s, o) => s + o.receivedZat, 0);
    const spent = db.select().from(spends).all();
    expect(spent.every((s) => s.txid.startsWith(SEED_TXID_PREFIX) && s.label?.startsWith("Demo:"))).toBe(true);
    expect(spent.reduce((s, x) => s + x.amountZat, 0)).toBeLessThan(raised);
  });

  it("skips offers that do not exist", () => {
    const db = openDb(":memory:");
    expect(seedDemoActivity(db, "org", { now: NOW, rateKzt: 20_000 })).toEqual({ ordersInserted: 0, spendsInserted: 0, checkinsInserted: 0 });
  });
});

describe("demoStart", () => {
  it("lands on 19:00 Astana time", () => {
    const t = demoStart(NOW, 7);
    expect(new Date(t).toISOString()).toBe("2026-12-27T14:00:00.000Z");
  });
  it("keeps an existing 19:00 time that is still ahead, replaces others", () => {
    const t = demoStart(NOW, 7);
    expect(demoStart(NOW + 2 * 86_400_000, 7, t)).toBe(t);
    expect(demoStart(NOW + 7 * 86_400_000, 7, t)).not.toBe(t);
    expect(demoStart(NOW, 7, t + 60_000)).toBe(t);
  });
});
