import { beforeEach, describe, expect, it } from "vitest";
import { openDb, schema, type DB } from "../db";
import { generatePassKey, signChallenge, type PassKey } from "./crypto";
import { createChallenge, getChallengeView, respond } from "./challenges";
import {
  DAY_MS,
  ENTRY_COOLDOWN_MS,
  computeValidity,
  entryDecision,
  memberCount,
  membershipCounts,
  membershipView,
  parseValidityDays,
  paymentTime,
} from "./membership";

const T0 = 1_700_000_000_000;

describe("computeValidity", () => {
  it("is empty without payments", () => {
    expect(computeValidity([], 30)).toEqual({ validFrom: null, validUntil: null, payments: 0 });
  });
  it("one payment: valid N days from the payment", () => {
    expect(computeValidity([T0], 30)).toEqual({ validFrom: T0, validUntil: T0 + 30 * DAY_MS, payments: 1 });
  });
  it("early renewal extends from the current valid-until (nothing lost)", () => {
    const v = computeValidity([T0, T0 + 10 * DAY_MS], 30);
    expect(v.validFrom).toBe(T0);
    expect(v.validUntil).toBe(T0 + 60 * DAY_MS);
  });
  it("late renewal starts a new period from the payment time", () => {
    const late = T0 + 45 * DAY_MS;
    expect(computeValidity([T0, late], 30)).toMatchObject({ validFrom: late, validUntil: late + 30 * DAY_MS });
  });
  it("order of input does not matter", () => {
    const times = [T0 + 40 * DAY_MS, T0, T0 + 5 * DAY_MS];
    expect(computeValidity(times, 30)).toEqual(computeValidity([...times].reverse(), 30));
    expect(computeValidity(times, 30).validUntil).toBe(T0 + 90 * DAY_MS);
  });
  it("renewal exactly at expiry continues the period", () => {
    expect(computeValidity([T0, T0 + 30 * DAY_MS], 30)).toMatchObject({ validFrom: T0, validUntil: T0 + 60 * DAY_MS });
  });
});

describe("paymentTime", () => {
  it("prefers block time, then paidAt, then first seen, then created", () => {
    expect(paymentTime({ blockTime: 3, paidAt: 2, firstSeenAt: 1, createdAt: 0 })).toBe(3);
    expect(paymentTime({ blockTime: null, paidAt: 2, firstSeenAt: 1, createdAt: 0 })).toBe(2);
    expect(paymentTime({ blockTime: null, paidAt: null, firstSeenAt: 1, createdAt: 0 })).toBe(1);
    expect(paymentTime({ blockTime: null, paidAt: null, createdAt: 7 })).toBe(7);
  });
});

describe("entryDecision", () => {
  const v = { validUntil: T0 + DAY_MS, payments: 1 };
  it("admits a valid pass with no recent entry", () => {
    expect(entryDecision(v, null, T0, 60_000)).toEqual({ ok: true });
  });
  it("rejects an unpaid pass", () => {
    expect(entryDecision({ validUntil: null, payments: 0 }, null, T0)).toEqual({ ok: false, reason: "not_paid" });
  });
  it("rejects at and after valid-until", () => {
    expect(entryDecision(v, null, T0 + DAY_MS)).toEqual({ ok: false, reason: "membership_expired" });
    expect(entryDecision(v, null, T0 + 2 * DAY_MS)).toEqual({ ok: false, reason: "membership_expired" });
  });
  it("applies the cooldown, then admits again", () => {
    expect(entryDecision(v, T0, T0 + 59_000, 60_000)).toEqual({ ok: false, reason: "cooldown" });
    expect(entryDecision(v, T0, T0 + 60_000, 60_000)).toEqual({ ok: true });
  });
  it("cooldown 0 disables it", () => {
    expect(entryDecision(v, T0, T0 + 1, 0)).toEqual({ ok: true });
  });
});

describe("parseValidityDays", () => {
  it("empty means a one-off pass", () => {
    expect(parseValidityDays("")).toBeNull();
    expect(parseValidityDays("  ")).toBeNull();
    expect(parseValidityDays(undefined)).toBeNull();
  });
  it("accepts 1..3660 whole days", () => {
    expect(parseValidityDays("30")).toBe(30);
    expect(parseValidityDays(" 1 ")).toBe(1);
    expect(parseValidityDays("3660")).toBe(3660);
  });
  it("rejects the rest", () => {
    for (const bad of ["0", "3661", "-1", "1.5", "abc"]) expect(parseValidityDays(bad)).toBe("invalid");
  });
});

// --- door decisions through the challenge engine ---

const CHECKER = "c".repeat(64);
let db: DB;
let key: PassKey;
let n = 0;

function addOrder(pubkey: string, status: "awaiting" | "paid", paidAt: number | null, offerId = "club") {
  const id = (++n).toString(16).padStart(32, "0");
  db.insert(schema.orders)
    .values({
      id,
      offerId,
      pubkey,
      address: `utest1addr${n}`,
      quoteZat: 1000,
      quoteRateKzt: 150000,
      quoteExpiresAt: T0 + 900_000,
      amountKzt: 1000,
      status,
      paidAt,
      createdAt: paidAt ?? T0,
    })
    .run();
  return id;
}

async function enter(orderId: string, now: number, k = key) {
  const ch = createChallenge("club", "checkin", CHECKER, { db, now });
  if (!ch.ok) throw new Error(ch.error);
  const sig = await signChallenge(k.secretHex, "checkin", ch.id, "club");
  const r = await respond(ch.id, { orderId, pubkey: k.pubkeyHex, sig }, { db, now: now + 1000 });
  return { r, id: ch.id, sig };
}

beforeEach(async () => {
  db = openDb(":memory:");
  key = await generatePassKey();
  db.insert(schema.organizers)
    .values({ id: "org", profileName: "Org", ufvk: "uviewtest", birthday: 1, zecdWallet: "w1", createdAt: T0 })
    .run();
  db.insert(schema.offers)
    .values({
      id: "club",
      organizerId: "org",
      type: "event",
      slug: "club",
      title: "Club",
      descriptionMd: "",
      priceKzt: 1000,
      capacity: 10,
      checkerToken: CHECKER,
      validityDays: 30,
      createdAt: T0,
    })
    .run();
});

describe("membership door", () => {
  it("admits the same pass many times (spaced past the cooldown) while valid", async () => {
    const o = addOrder(key.pubkeyHex, "paid", T0);
    expect((await enter(o, T0)).r).toMatchObject({ ok: true });
    expect((await enter(o, T0 + ENTRY_COOLDOWN_MS + 5_000)).r).toMatchObject({ ok: true });
    expect((await enter(o, T0 + DAY_MS)).r).toMatchObject({ ok: true });
    expect(db.select().from(schema.membershipEntries).all()).toHaveLength(3);
    expect(db.select().from(schema.checkins).all()).toHaveLength(0);
  });

  it("rejects a second entry within the cooldown", async () => {
    const o = addOrder(key.pubkeyHex, "paid", T0);
    await enter(o, T0);
    expect((await enter(o, T0 + 10_000)).r).toEqual({ ok: false, reason: "cooldown" });
  });

  it("never accepts the same challenge twice", async () => {
    const o = addOrder(key.pubkeyHex, "paid", T0);
    const first = await enter(o, T0);
    expect(first.r).toMatchObject({ ok: true });
    const replay = await respond(first.id, { orderId: o, pubkey: key.pubkeyHex, sig: first.sig }, { db, now: T0 + 2000 });
    expect(replay).toEqual({ ok: false, reason: "expired" });
  });

  it("rejects an expired pass, and admits it again after a renewal", async () => {
    const o = addOrder(key.pubkeyHex, "paid", T0);
    const later = T0 + 31 * DAY_MS;
    expect((await enter(o, later)).r).toEqual({ ok: false, reason: "membership_expired" });
    addOrder(key.pubkeyHex, "paid", later + 1000);
    expect((await enter(o, later + 2000)).r).toMatchObject({ ok: true });
  });

  it("an unpaid renewal order still admits on the earlier paid period", async () => {
    addOrder(key.pubkeyHex, "paid", T0);
    const renewal = addOrder(key.pubkeyHex, "awaiting", null);
    expect((await enter(renewal, T0 + DAY_MS)).r).toMatchObject({ ok: true });
  });

  it("not_paid when the key has no paid order", async () => {
    const o = addOrder(key.pubkeyHex, "awaiting", null);
    expect((await enter(o, T0)).r).toEqual({ ok: false, reason: "not_paid" });
  });

  it("rejects a signature from another key", async () => {
    const o = addOrder(key.pubkeyHex, "paid", T0);
    const other = await generatePassKey();
    const ch = createChallenge("club", "checkin", CHECKER, { db, now: T0 });
    if (!ch.ok) throw new Error();
    const sig = await signChallenge(other.secretHex, "checkin", ch.id, "club");
    expect(await respond(ch.id, { orderId: o, pubkey: key.pubkeyHex, sig }, { db, now: T0 + 1 })).toEqual({
      ok: false,
      reason: "bad_signature",
    });
  });

  it("challenge view carries valid-until for the checker", async () => {
    const o = addOrder(key.pubkeyHex, "paid", T0);
    const { id } = await enter(o, T0);
    expect(getChallengeView(id, { db, now: T0 + 2000 })?.validUntil).toBe(T0 + 30 * DAY_MS);
  });
});

describe("membership views and counts", () => {
  it("membershipView covers all paid orders of the key; null for unknown orders", () => {
    const o = addOrder(key.pubkeyHex, "paid", T0);
    addOrder(key.pubkeyHex, "paid", T0 + DAY_MS);
    expect(membershipView(o, T0 + 2 * DAY_MS, db)).toMatchObject({
      validityDays: 30,
      validUntil: T0 + 60 * DAY_MS,
      active: true,
      payments: 2,
    });
    expect(membershipView(o, T0 + 61 * DAY_MS, db)?.active).toBe(false);
    expect(membershipView("nope", T0, db)).toBeNull();
  });

  it("counts members (not renewals), active and expired", async () => {
    const a = await generatePassKey();
    const b = await generatePassKey();
    addOrder(a.pubkeyHex, "paid", T0);
    addOrder(a.pubkeyHex, "paid", T0 + 20 * DAY_MS);
    addOrder(b.pubkeyHex, "paid", T0);
    addOrder(key.pubkeyHex, "awaiting", null);
    expect(memberCount("club", db)).toBe(2);
    expect(membershipCounts("club", 30, T0 + 40 * DAY_MS, db)).toEqual({ active: 1, expired: 1 });
  });
});
