import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { openDb, schema, type DB } from "../db";
import { generatePassKey, signChallenge, type PassKey } from "./crypto";
import { fingerprint, type ChallengePurpose } from "./protocol";
import {
  ACCESS_SESSION_TTL_MS,
  ACCESS_TTL_MS,
  CHECKIN_TTL_MS,
  createChallenge,
  createRateLimiter,
  getChallengeView,
  hasAccess,
  respond,
} from "./challenges";

const T0 = 1_700_000_000_000;
const CHECKER = "c".repeat(64);
let db: DB;
let key: PassKey;
let n = 0;

function addOrder(offerId: string, pubkey: string, status: "awaiting" | "seen" | "paid" | "underpaid" = "paid") {
  const id = `order${++n}`;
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
      createdAt: T0,
    })
    .run();
  return id;
}

function mustCreate(offerId: string, purpose: ChallengePurpose, token?: string, now = T0) {
  const r = createChallenge(offerId, purpose, token, { db, now });
  if (!r.ok) throw new Error(r.error);
  return r;
}

async function answer(challengeId: string, offerId: string, purpose: ChallengePurpose, orderId: string, k = key, now = T0 + 1000) {
  const sig = await signChallenge(k.secretHex, purpose, challengeId, offerId);
  return respond(challengeId, { orderId, pubkey: k.pubkeyHex, sig }, { db, now });
}

beforeEach(async () => {
  db = openDb(":memory:");
  key = await generatePassKey();
  db.insert(schema.organizers)
    .values({ id: "org", profileName: "Org", ufvk: "uviewtest", birthday: 1, zecdWallet: "w1", createdAt: T0 })
    .run();
  const offer = { organizerId: "org", descriptionMd: "", createdAt: T0 };
  db.insert(schema.offers)
    .values([
      { ...offer, id: "ev1", type: "event", slug: "ev1", title: "Event 1", priceKzt: 1000, checkerToken: CHECKER },
      { ...offer, id: "ev2", type: "event", slug: "ev2", title: "Event 2", priceKzt: 1000, checkerToken: "d".repeat(64) },
      { ...offer, id: "co1", type: "course", slug: "co1", title: "Course", priceKzt: 1000, contentKind: "page" },
      { ...offer, id: "fu1", type: "fundraiser", slug: "fu1", title: "Fund" },
    ])
    .run();
});

describe("createChallenge", () => {
  it("creates a checkin challenge with the checker token and a 60 s TTL", () => {
    const r = mustCreate("ev1", "checkin", CHECKER);
    expect(r.id).toMatch(/^[0-9a-f]{64}$/);
    expect(r.expiresAt).toBe(T0 + CHECKIN_TTL_MS);
  });
  it("refuses checkin with a wrong or missing checker token", () => {
    expect(createChallenge("ev1", "checkin", "d".repeat(64), { db })).toEqual({ ok: false, error: "forbidden" });
    expect(createChallenge("ev1", "checkin", undefined, { db })).toEqual({ ok: false, error: "forbidden" });
    expect(createChallenge("ev1", "checkin", "", { db })).toEqual({ ok: false, error: "forbidden" });
  });
  it("refuses checkin for non-events and access for non-courses", () => {
    expect(createChallenge("co1", "checkin", CHECKER, { db })).toEqual({ ok: false, error: "bad_purpose" });
    expect(createChallenge("fu1", "access", undefined, { db })).toEqual({ ok: false, error: "bad_purpose" });
    expect(createChallenge("ev1", "bogus" as ChallengePurpose, CHECKER, { db })).toEqual({ ok: false, error: "bad_purpose" });
  });
  it("refuses unknown offers", () => {
    expect(createChallenge("nope", "access", undefined, { db })).toEqual({ ok: false, error: "unknown_offer" });
  });
  it("creates an access challenge with a 5 min TTL and no token", () => {
    expect(mustCreate("co1", "access").expiresAt).toBe(T0 + ACCESS_TTL_MS);
  });
});

describe("respond: checkin", () => {
  it("admits a paid pass and exposes only its fingerprint", async () => {
    const orderId = addOrder("ev1", key.pubkeyHex);
    const ch = mustCreate("ev1", "checkin", CHECKER);
    expect(await answer(ch.id, "ev1", "checkin", orderId)).toMatchObject({ ok: true, purpose: "checkin" });
    const view = getChallengeView(ch.id, { db, now: T0 + 2000 })!;
    expect(view.status).toBe("ok");
    expect(view.fingerprint).toBe(fingerprint(key.pubkeyHex));
    expect(Object.keys(view)).not.toContain("resultOrderId");
    expect(JSON.stringify(view)).not.toContain(orderId);
    expect(JSON.stringify(view)).not.toContain(key.pubkeyHex);
    expect(db.select().from(schema.checkins).all()).toHaveLength(1);
  });

  it("returns null for an unknown challenge", async () => {
    expect(await respond("nope", { orderId: "x", pubkey: key.pubkeyHex, sig: "00" }, { db })).toBeNull();
  });

  it("rejects an expired challenge", async () => {
    const orderId = addOrder("ev1", key.pubkeyHex);
    const ch = mustCreate("ev1", "checkin", CHECKER);
    expect(await answer(ch.id, "ev1", "checkin", orderId, key, T0 + CHECKIN_TTL_MS)).toEqual({ ok: false, reason: "expired" });
    expect(getChallengeView(ch.id, { db })!.status).toBe("expired");
    expect(db.select().from(schema.checkins).all()).toHaveLength(0);
  });

  it("reports an unanswered challenge past its TTL as expired in the view", () => {
    const ch = mustCreate("ev1", "checkin", CHECKER);
    expect(getChallengeView(ch.id, { db, now: T0 + CHECKIN_TTL_MS + 1 })).toMatchObject({
      status: "expired",
      rejectReason: "expired",
    });
  });

  it("rejects an unknown order", async () => {
    const ch = mustCreate("ev1", "checkin", CHECKER);
    expect(await answer(ch.id, "ev1", "checkin", "ghost")).toEqual({ ok: false, reason: "unknown_order" });
  });

  it("rejects a pass for another event (wrong_event)", async () => {
    const orderId = addOrder("ev2", key.pubkeyHex);
    const ch = mustCreate("ev1", "checkin", CHECKER);
    expect(await answer(ch.id, "ev1", "checkin", orderId)).toEqual({ ok: false, reason: "wrong_event" });
  });

  it.each(["awaiting", "seen", "underpaid"] as const)("rejects an order in status %s (not_paid)", async (status) => {
    const orderId = addOrder("ev1", key.pubkeyHex, status);
    const ch = mustCreate("ev1", "checkin", CHECKER);
    expect(await answer(ch.id, "ev1", "checkin", orderId)).toEqual({ ok: false, reason: "not_paid" });
  });

  it("rejects a valid signature from a key that does not own the order", async () => {
    const orderId = addOrder("ev1", key.pubkeyHex);
    const other = await generatePassKey();
    const ch = mustCreate("ev1", "checkin", CHECKER);
    expect(await answer(ch.id, "ev1", "checkin", orderId, other)).toEqual({ ok: false, reason: "bad_signature" });
  });

  it("rejects a forged / malformed signature", async () => {
    const orderId = addOrder("ev1", key.pubkeyHex);
    for (const sig of ["00".repeat(64), "zz", ""]) {
      const ch = mustCreate("ev1", "checkin", CHECKER);
      expect(await respond(ch.id, { orderId, pubkey: key.pubkeyHex, sig }, { db, now: T0 + 1 })).toEqual({
        ok: false,
        reason: "bad_signature",
      });
    }
  });

  it("rejects a signature made for another purpose", async () => {
    const orderId = addOrder("ev1", key.pubkeyHex);
    const ch = mustCreate("ev1", "checkin", CHECKER);
    const sig = await signChallenge(key.secretHex, "access", ch.id, "ev1");
    expect(await respond(ch.id, { orderId, pubkey: key.pubkeyHex, sig }, { db, now: T0 + 1 })).toEqual({
      ok: false,
      reason: "bad_signature",
    });
  });

  it("cannot replay a signature on another challenge", async () => {
    const orderId = addOrder("ev1", key.pubkeyHex);
    const ch1 = mustCreate("ev1", "checkin", CHECKER);
    const ch2 = mustCreate("ev1", "checkin", CHECKER);
    const sig = await signChallenge(key.secretHex, "checkin", ch1.id, "ev1");
    expect(await respond(ch2.id, { orderId, pubkey: key.pubkeyHex, sig }, { db, now: T0 + 1 })).toEqual({
      ok: false,
      reason: "bad_signature",
    });
    expect(db.select().from(schema.checkins).all()).toHaveLength(0);
  });

  it("checks a pass in only once (already_used)", async () => {
    const orderId = addOrder("ev1", key.pubkeyHex);
    const ch1 = mustCreate("ev1", "checkin", CHECKER);
    const ch2 = mustCreate("ev1", "checkin", CHECKER);
    expect((await answer(ch1.id, "ev1", "checkin", orderId))!.ok).toBe(true);
    expect(await answer(ch2.id, "ev1", "checkin", orderId)).toEqual({ ok: false, reason: "already_used" });
    expect(getChallengeView(ch2.id, { db, now: T0 + 2000 })).toMatchObject({
      status: "rejected",
      rejectReason: "already_used",
    });
    expect(getChallengeView(ch2.id, { db, now: T0 + 2000 })!.fingerprint).toBeUndefined();
  });

  it("answers a challenge only once, even with a second valid pass", async () => {
    const o1 = addOrder("ev1", key.pubkeyHex);
    const k2 = await generatePassKey();
    const o2 = addOrder("ev1", k2.pubkeyHex);
    const ch = mustCreate("ev1", "checkin", CHECKER);
    expect((await answer(ch.id, "ev1", "checkin", o1))!.ok).toBe(true);
    expect(await answer(ch.id, "ev1", "checkin", o2, k2)).toEqual({ ok: false, reason: "expired" });
    expect(db.select().from(schema.checkins).all()).toHaveLength(1);
    // The first result is kept.
    expect(getChallengeView(ch.id, { db, now: T0 + 2000 })!.fingerprint).toBe(fingerprint(key.pubkeyHex));
  });

  it("a rejected challenge cannot be answered again", async () => {
    const orderId = addOrder("ev1", key.pubkeyHex);
    const ch = mustCreate("ev1", "checkin", CHECKER);
    expect(await answer(ch.id, "ev1", "checkin", "ghost")).toEqual({ ok: false, reason: "unknown_order" });
    expect(await answer(ch.id, "ev1", "checkin", orderId)).toEqual({ ok: false, reason: "expired" });
    expect(getChallengeView(ch.id, { db, now: T0 + 2000 })!.rejectReason).toBe("unknown_order");
  });

  it("concurrent answers to one challenge admit only one", async () => {
    const o1 = addOrder("ev1", key.pubkeyHex);
    const k2 = await generatePassKey();
    const o2 = addOrder("ev1", k2.pubkeyHex);
    const ch = mustCreate("ev1", "checkin", CHECKER);
    const res = await Promise.all([answer(ch.id, "ev1", "checkin", o1), answer(ch.id, "ev1", "checkin", o2, k2)]);
    expect(res.filter((r) => r!.ok)).toHaveLength(1);
    expect(db.select().from(schema.checkins).all()).toHaveLength(1);
  });
});

describe("respond: access", () => {
  it("creates a 24 h access session and hasAccess accepts it for that offer only", async () => {
    const orderId = addOrder("co1", key.pubkeyHex);
    const ch = mustCreate("co1", "access");
    const r = await answer(ch.id, "co1", "access", orderId);
    if (!r || !r.ok) throw new Error("expected ok");
    expect(r.accessToken).toMatch(/^[0-9a-f]{64}$/);
    expect(r.accessExpiresAt).toBe(T0 + 1000 + ACCESS_SESSION_TTL_MS);
    const row = db.select().from(schema.accessSessions).where(eq(schema.accessSessions.token, r.accessToken!)).get();
    expect(row?.orderId).toBe(orderId);

    expect(hasAccess("co1", r.accessToken, { db, now: T0 + 2000 })).toBe(true);
    expect(hasAccess("ev1", r.accessToken, { db, now: T0 + 2000 })).toBe(false);
    expect(hasAccess("co1", "f".repeat(64), { db, now: T0 + 2000 })).toBe(false);
    expect(hasAccess("co1", undefined, { db })).toBe(false);
    expect(hasAccess("co1", r.accessToken, { db, now: r.accessExpiresAt! })).toBe(false);
    // No check-in rows for access.
    expect(db.select().from(schema.checkins).all()).toHaveLength(0);
  });

  it("allows repeated access with new challenges", async () => {
    const orderId = addOrder("co1", key.pubkeyHex);
    for (let i = 0; i < 3; i++) {
      const ch = mustCreate("co1", "access");
      expect((await answer(ch.id, "co1", "access", orderId))!.ok).toBe(true);
    }
    expect(db.select().from(schema.accessSessions).all()).toHaveLength(3);
  });

  it("rejects an unpaid order and creates no session", async () => {
    const orderId = addOrder("co1", key.pubkeyHex, "seen");
    const ch = mustCreate("co1", "access");
    expect(await answer(ch.id, "co1", "access", orderId)).toEqual({ ok: false, reason: "not_paid" });
    expect(db.select().from(schema.accessSessions).all()).toHaveLength(0);
  });

  it("access expires after 5 minutes", async () => {
    const orderId = addOrder("co1", key.pubkeyHex);
    const ch = mustCreate("co1", "access");
    expect(await answer(ch.id, "co1", "access", orderId, key, T0 + ACCESS_TTL_MS + 1)).toEqual({
      ok: false,
      reason: "expired",
    });
  });
});

describe("rate limiter", () => {
  it("allows 30 per minute per key", () => {
    const allow = createRateLimiter(30, 60_000);
    for (let i = 0; i < 30; i++) expect(allow("a", T0)).toBe(true);
    expect(allow("a", T0 + 1)).toBe(false);
    expect(allow("b", T0 + 1)).toBe(true);
    expect(allow("a", T0 + 60_000)).toBe(true);
  });
});
