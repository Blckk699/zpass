import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { openDb, schema, type DB } from "../../../db";
import { checkerStats, createEvent, getOwnedEvent, parseEventInput, rotateCheckerToken, seatsLeft } from "./events";

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;
let db: DB;
let n = 0;

const good = { title: "  Zcash   meetup ", description: "Talks\r\nand tea", price: "5 000", capacity: "3", startsAt: String(T0 + 48 * HOUR) };

function addOrder(offerId: string, status: "awaiting" | "paid" | "underpaid" = "paid") {
  const id = `o${++n}`;
  db.insert(schema.orders)
    .values({
      id, offerId, pubkey: "a".repeat(64), address: `utest1addr${n}`, quoteZat: 1, quoteRateKzt: 1,
      quoteExpiresAt: T0, amountKzt: 1, status, createdAt: T0,
    })
    .run();
  return id;
}

beforeEach(() => {
  db = openDb(":memory:");
  for (const id of ["org", "org2"])
    db.insert(schema.organizers)
      .values({ id, profileName: id, ufvk: "uview", birthday: 1, zecdWallet: `w-${id}`, createdAt: T0 })
      .run();
});

describe("parseEventInput", () => {
  it("normalizes a valid form", () => {
    const r = parseEventInput(good, T0);
    expect(r).toEqual({
      ok: true,
      value: { title: "Zcash meetup", description: "Talks\nand tea", priceKzt: 5000, capacity: 3, startsAt: T0 + 48 * HOUR },
    });
  });
  it("reports every bad field", () => {
    const r = parseEventInput({ title: " ", price: "12.5", capacity: "0", startsAt: "" }, T0);
    expect(r).toEqual({ ok: false, errors: { title: "required", price: "notInteger", capacity: "tooSmall", startsAt: "required" } });
  });
  it("rejects too long, too large, negative and past values", () => {
    const r = parseEventInput(
      { title: "x".repeat(121), description: "d".repeat(5001), price: "-5", capacity: "100001", startsAt: String(T0 - 25 * HOUR) },
      T0,
    );
    expect(r).toEqual({
      ok: false,
      errors: { title: "tooLong", description: "tooLong", price: "notInteger", capacity: "tooLarge", startsAt: "past" },
    });
    expect(parseEventInput({ ...good, startsAt: "tomorrow" }, T0)).toMatchObject({ errors: { startsAt: "invalidDate" } });
    expect(parseEventInput({ ...good, price: "10000001" }, T0)).toMatchObject({ errors: { price: "tooLarge" } });
  });
  it("allows an event that started less than a day ago", () => {
    expect(parseEventInput({ ...good, startsAt: String(T0 - HOUR) }, T0).ok).toBe(true);
  });
  it("ignores non-string fields", () => {
    expect(parseEventInput({ ...good, title: 42 as unknown as string }, T0)).toMatchObject({ errors: { title: "required" } });
  });
});

describe("createEvent", () => {
  it("creates an event offer with a slug and a 256-bit checker token", () => {
    const r = parseEventInput(good, T0);
    if (!r.ok) throw new Error();
    const ev = createEvent("org", r.value, { db, now: T0 });
    const row = db.select().from(schema.offers).where(eq(schema.offers.id, ev.id)).get()!;
    expect(row).toMatchObject({
      type: "event", organizerId: "org", title: "Zcash meetup", priceKzt: 5000, capacity: 3,
      startsAt: T0 + 48 * HOUR, checkerToken: ev.checkerToken, createdAt: T0,
    });
    expect(ev.slug).toMatch(/^zcash-meetup-[0-9a-f]{6}$/);
    expect(ev.checkerToken).toMatch(/^[0-9a-f]{64}$/);
    expect(getOwnedEvent("org", ev.id, { db })?.checkerToken).toBe(ev.checkerToken);
    expect(getOwnedEvent("org2", ev.id, { db })).toBeNull();
  });
});

function makeEvent(capacity = 3) {
  const r = parseEventInput({ ...good, capacity: String(capacity) }, T0);
  if (!r.ok) throw new Error();
  return createEvent("org", r.value, { db, now: T0 });
}

describe("seatsLeft", () => {
  it("counts only paid orders and never goes below zero", () => {
    const ev = makeEvent(2);
    expect(seatsLeft({ id: ev.id, capacity: 2 }, { db })).toBe(2);
    addOrder(ev.id, "awaiting");
    addOrder(ev.id, "underpaid");
    addOrder(ev.id);
    expect(seatsLeft({ id: ev.id, capacity: 2 }, { db })).toBe(1);
    addOrder(ev.id);
    addOrder(ev.id);
    expect(seatsLeft({ id: ev.id, capacity: 2 }, { db })).toBe(0);
    expect(seatsLeft({ id: ev.id, capacity: null }, { db })).toBeNull();
  });
});

describe("checkerStats", () => {
  it("requires the event's checker token", () => {
    const ev = makeEvent();
    const other = makeEvent();
    expect(checkerStats(ev.id, undefined, { db })).toEqual({ ok: false, error: "forbidden" });
    expect(checkerStats(ev.id, "", { db })).toEqual({ ok: false, error: "forbidden" });
    expect(checkerStats(ev.id, other.checkerToken, { db })).toEqual({ ok: false, error: "forbidden" });
    expect(checkerStats("nope", ev.checkerToken, { db })).toEqual({ ok: false, error: "unknown_offer" });
  });
  it("refuses non-event offers", () => {
    db.insert(schema.offers)
      .values({ id: "co", organizerId: "org", type: "course", slug: "co", title: "C", checkerToken: "t", createdAt: T0 })
      .run();
    expect(checkerStats("co", "t", { db })).toEqual({ ok: false, error: "unknown_offer" });
  });
  it("counts admitted passes of this event only", () => {
    const ev = makeEvent();
    const other = makeEvent();
    const a = addOrder(ev.id);
    addOrder(ev.id);
    const b = addOrder(other.id);
    db.insert(schema.checkins).values([{ orderId: a, checkedAt: T0 }, { orderId: b, checkedAt: T0 }]).run();
    expect(checkerStats(ev.id, ev.checkerToken, { db })).toEqual({
      ok: true,
      stats: { title: "Zcash meetup", startsAt: T0 + 48 * HOUR, capacity: 3, sold: 2, admitted: 1 },
    });
  });
});

describe("rotateCheckerToken (#64)", () => {
  it("replaces the door token for the owner only", () => {
    const ev = makeEvent();
    expect(rotateCheckerToken("org2", ev.id, { db })).toBeNull();
    expect(getOwnedEvent("org", ev.id, { db })?.checkerToken).toBe(ev.checkerToken);
    const fresh = rotateCheckerToken("org", ev.id, { db });
    expect(fresh).toMatch(/^[0-9a-f]{64}$/);
    expect(fresh).not.toBe(ev.checkerToken);
    expect(getOwnedEvent("org", ev.id, { db })?.checkerToken).toBe(fresh);
  });
});
