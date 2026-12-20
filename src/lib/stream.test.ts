import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { offers, orders } from "../db/schema";
import { createOrder, OrderError } from "./orders";
import { encodeMemo, MEMO_MAX_BYTES, MEMO_MESSAGE_MAX_BYTES, parseMemo, parseMemoMessage, parseZip321 } from "./protocol";
import { FUND, ORG, seededDb } from "./orders.fixtures";
import { DONOR_MESSAGE_MAX_CHARS, maskProfanity, sanitizeDonorMessage } from "./stream-message";
import { loadStreamByOverlayToken, loadStreamBySlug, overlayFeed, recentMessages } from "./stream";

const PK = "ab".repeat(32);
const STREAM = "5".repeat(32);
const TOKEN = "7".repeat(64);

describe("memo with a donor message", () => {
  it("keeps ZPASS1 parsing and carries the message after a newline", () => {
    const memo = encodeMemo(PK, "Привет, стрим! 🎉");
    expect(memo).toBe(`ZPASS1:${PK}\nПривет, стрим! 🎉`);
    expect(parseMemo(memo + "\0\0")).toBe(PK);
    expect(parseMemoMessage(memo + "\0\0")).toBe("Привет, стрим! 🎉");
    expect(parseMemoMessage(encodeMemo(PK))).toBeNull();
    expect(parseMemoMessage("hello\nworld")).toBeNull();
    expect(encodeMemo(PK, null)).toBe(`ZPASS1:${PK}`);
  });

  it("fits the 512-byte memo", () => {
    expect(MEMO_MESSAGE_MAX_BYTES).toBe(MEMO_MAX_BYTES - 72);
    expect(new TextEncoder().encode(encodeMemo(PK, "я".repeat(220))).length).toBe(512);
    expect(() => encodeMemo(PK, "я".repeat(221))).toThrow();
  });
});

describe("sanitizeDonorMessage", () => {
  it("normalizes and limits", () => {
    expect(sanitizeDonorMessage(undefined)).toEqual({ ok: true, message: null });
    expect(sanitizeDonorMessage("   ")).toEqual({ ok: true, message: null });
    expect(sanitizeDonorMessage("  hi\n\nthere\u200b\u202e ")).toEqual({ ok: true, message: "hi there" });
    expect(sanitizeDonorMessage("<b>x</b>")).toEqual({ ok: true, message: "<b>x</b>" }); // React escapes on render
    expect(sanitizeDonorMessage("x".repeat(DONOR_MESSAGE_MAX_CHARS))).toMatchObject({ ok: true });
    expect(sanitizeDonorMessage("x".repeat(DONOR_MESSAGE_MAX_CHARS + 1))).toEqual({ ok: false, error: "too_long" });
    expect(sanitizeDonorMessage(42)).toEqual({ ok: false, error: "bad_message" });
  });

  it("masks common profanity for the stream", () => {
    expect(maskProfanity("what the fuck")).toBe("what the f***");
    expect(maskProfanity("ну бля")).toBe("ну б**");
    expect(maskProfanity("hello world")).toBe("hello world");
    expect(maskProfanity("ебать")).not.toContain("ебать");
  });
});

function streamDb() {
  const db = seededDb();
  db.insert(offers)
    .values({ id: STREAM, organizerId: ORG, type: "fundraiser", slug: "st", title: "Stream", minConf: 0, overlayToken: TOKEN, createdAt: 0 })
    .run();
  return db;
}
let n = 0;
const deps = (db: ReturnType<typeof streamDb>) => ({ db, zecd: { newAddress: async () => `utest1s${++n}` }, rate: async () => 150000, now: () => 1000 });

describe("stream orders", () => {
  it("puts the message into the memo of the ZIP-321 request", async () => {
    const db = streamDb();
    const o = await createOrder({ offerId: STREAM, pubkey: PK, amountKzt: 1000, message: " gg \n wp " }, deps(db));
    const memo = parseZip321(o.uri).memo;
    expect(parseMemo(memo)).toBe(PK);
    expect(parseMemoMessage(memo)).toBe("gg wp");
    expect(db.select().from(orders).where(eq(orders.id, o.orderId)).get()?.donorMessage).toBe("gg wp");
  });

  it("refuses messages on non-stream offers and over-long messages", async () => {
    const db = streamDb();
    const err = (p: Promise<unknown>) => p.then(() => "ok", (e) => (e instanceof OrderError ? e.code : String(e)));
    expect(await err(createOrder({ offerId: FUND, pubkey: PK, amountKzt: 1000, message: "hi" }, deps(db)))).toBe("bad_message");
    expect(await err(createOrder({ offerId: STREAM, pubkey: PK, amountKzt: 1000, message: "x".repeat(500) }, deps(db)))).toBe("bad_message");
    expect(await err(createOrder({ offerId: FUND, pubkey: PK, amountKzt: 1000 }, deps(db)))).toBe("ok");
  });
});

describe("overlay feed", () => {
  function paid(db: ReturnType<typeof streamDb>, id: string, paidAt: number, message: string | null, hidden = false) {
    db.insert(orders)
      .values({
        id, offerId: STREAM, pubkey: PK, address: `ua-${id}`, quoteZat: 1, quoteRateKzt: 1, quoteExpiresAt: 0, amountKzt: 1000,
        status: "paid", receivedZat: 500_000, paidAt, donorMessage: message, donorMessageHidden: hidden, createdAt: 0,
      })
      .run();
  }

  it("starts at the latest donation, then returns new ones in order with masked / hidden messages", () => {
    const db = streamDb();
    expect(loadStreamBySlug(db, "st")?.id).toBe(STREAM);
    expect(loadStreamBySlug(db, "fu")).toBeUndefined();
    expect(loadStreamByOverlayToken(db, TOKEN)?.id).toBe(STREAM);
    expect(loadStreamByOverlayToken(db, "nope")).toBeUndefined();

    paid(db, "a".repeat(32), 100, "old");
    const first = overlayFeed(db, STREAM, null);
    expect(first.alerts).toEqual([]);

    paid(db, "b".repeat(32), 200, "fuck yeah");
    paid(db, "c".repeat(32), 200, "secret", true);
    paid(db, "d".repeat(32), 300, null);
    const next = overlayFeed(db, STREAM, first.cursor);
    expect(next.alerts.map((a) => a.message)).toEqual(["f*** yeah", null, null]);
    expect(next.alerts[0].amountZat).toBe(500_000);
    expect(overlayFeed(db, STREAM, next.cursor).alerts).toEqual([]);
    expect(overlayFeed(db, STREAM, "garbage").alerts).toEqual([]);

    expect(recentMessages(db, STREAM).map((m) => m.message)).toEqual(["f*** yeah", "old"]);
  });
});
