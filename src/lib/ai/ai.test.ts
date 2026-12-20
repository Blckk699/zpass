import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { openDb, schema, type DB } from "../../db";
import { generatePassKey, type PassKey } from "../crypto";
import { computeEconomics, debitCredit, handleAiRequest, offerEconomics, passBalance } from "./engine";
import { OverpayError, overpayConfig, parseDelivered, runInference, unwrapOrder } from "./overpay";
import { buildPrompt } from "./prompts";
import { canonicalRequest, parseSignedRequest, signAiRequest, verifyAiRequest } from "./protocol";

const T0 = 1_700_000_000_000;
const OFFER = "a".repeat(32);
const ORDER = "b".repeat(32);
const CFG = { token: "test", model: "m" };
let db: DB;
let key: PassKey;

function setup(credits = 3, status: "paid" | "awaiting" = "paid") {
  db = openDb(":memory:");
  db.insert(schema.organizers).values({ id: "org", profileName: "O", ufvk: "uview", birthday: 1, zecdWallet: "w", createdAt: T0 }).run();
  db.insert(schema.offers)
    .values({ id: OFFER, organizerId: "org", type: "ai", slug: "ai", title: "AI", priceKzt: 1000, aiCredits: credits, contentMd: "Memos are 512 bytes.", createdAt: T0 })
    .run();
  db.insert(schema.orders)
    .values({ id: ORDER, offerId: OFFER, pubkey: key.pubkeyHex, address: "utest1", quoteZat: 1, quoteRateKzt: 1, quoteExpiresAt: T0, amountKzt: 1000, status, createdAt: T0 })
    .run();
}

const sign = (text = "What is a memo?", opts: { ts?: number; nonce?: string } = {}) =>
  signAiRequest(key.secretHex, OFFER, ORDER, { product: "tutor", text }, { ts: T0, ...opts });
const ok = vi.fn(async (_cfg: unknown, _prompt: string) => ({ answer: "A memo is…", chargedCents: 0.12 }));
const deps = (extra = {}) => ({ db, now: () => T0 + 1000, config: CFG, infer: ok, allow: () => true, ...extra });

beforeEach(async () => {
  key = await generatePassKey();
  ok.mockClear();
  setup();
});

describe("signing", () => {
  it("verifies its own signature and rejects any change", async () => {
    const r = await sign();
    expect(await verifyAiRequest(key.pubkeyHex, OFFER, r)).toBe(true);
    expect(await verifyAiRequest(key.pubkeyHex, OFFER, { ...r, text: "other" })).toBe(false);
    expect(await verifyAiRequest(key.pubkeyHex, OFFER, { ...r, nonce: "0".repeat(32) })).toBe(false);
    expect(await verifyAiRequest(key.pubkeyHex, "c".repeat(32), r)).toBe(false);
    const other = await generatePassKey();
    expect(await verifyAiRequest(other.pubkeyHex, OFFER, r)).toBe(false);
  });
  it("canonical request ignores target for tutor and binds it for translation", () => {
    expect(canonicalRequest({ product: "tutor", text: "x", target: "ru" })).toBe(canonicalRequest({ product: "tutor", text: "x" }));
    expect(canonicalRequest({ product: "translate", text: "x", target: "ru" })).not.toBe(
      canonicalRequest({ product: "translate", text: "x", target: "kk" }),
    );
  });
  it("parses only well-formed bodies", async () => {
    const r = await sign();
    expect(parseSignedRequest(r)).toEqual(r);
    expect(parseSignedRequest({ ...r, product: "image" })).toBeNull();
    expect(parseSignedRequest({ ...r, text: "x".repeat(2001) })).toBeNull();
    expect(parseSignedRequest({ ...r, product: "translate" })).toBeNull(); // no target
    expect(parseSignedRequest({ ...r, sig: "zz" })).toBeNull();
  });
});

describe("handleAiRequest", () => {
  it("answers, debits one credit and records the cost", async () => {
    const res = await handleAiRequest(OFFER, await sign(), deps());
    expect(res).toMatchObject({ ok: true, answer: "A memo is…", remaining: 2, credits: 3 });
    expect(ok.mock.calls[0][1]).toContain("Memos are 512 bytes.");
    expect(passBalance(OFFER, ORDER, db)?.remaining).toBe(2);
    const e = offerEconomics(OFFER, db)!;
    expect(e.requests).toBe(1);
    expect(e.avgCostCents).toBeCloseTo(0.12);
  });
  it("rejects a replayed request without a second debit", async () => {
    const r = await sign();
    await handleAiRequest(OFFER, r, deps());
    expect(await handleAiRequest(OFFER, r, deps())).toMatchObject({ ok: false, error: "replay" });
    expect(ok).toHaveBeenCalledTimes(1);
    expect(passBalance(OFFER, ORDER, db)?.remaining).toBe(2);
  });
  it("rejects stale timestamps, bad signatures, unpaid passes, and no config", async () => {
    expect(await handleAiRequest(OFFER, await sign("q", { ts: T0 - 10 * 60_000 }), deps())).toMatchObject({ error: "stale" });
    const r = await sign();
    expect(await handleAiRequest(OFFER, { ...r, text: "tampered" }, deps())).toMatchObject({ error: "bad_signature" });
    expect(await handleAiRequest(OFFER, r, deps({ config: null }))).toMatchObject({ error: "not_configured" });
    setup(3, "awaiting");
    expect(await handleAiRequest(OFFER, await sign(), deps())).toMatchObject({ error: "not_paid" });
    expect(ok).not.toHaveBeenCalled();
  });
  it("stops at zero credits", async () => {
    setup(1);
    expect((await handleAiRequest(OFFER, await sign("a"), deps())).ok).toBe(true);
    expect(await handleAiRequest(OFFER, await sign("b"), deps())).toMatchObject({ ok: false, error: "no_credits", remaining: 0 });
    expect(ok).toHaveBeenCalledTimes(1);
  });
  it("refunds the credit when Overpay fails", async () => {
    const fail = vi.fn(async () => {
      throw new OverpayError("failed", "x");
    });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await handleAiRequest(OFFER, await sign(), deps({ infer: fail }))).toMatchObject({ ok: false, error: "upstream", remaining: 3 });
    expect(warn.mock.calls.flat().join(" ")).not.toContain(ORDER);
    warn.mockRestore();
    const row = db.select().from(schema.aiRequests).get()!;
    expect(row.status).toBe("failed");
    expect(Object.keys(row)).not.toContain("orderId");
  });
  it("applies the rate limit", async () => {
    expect(await handleAiRequest(OFFER, await sign(), deps({ allow: () => false }))).toMatchObject({ error: "rate_limited" });
  });
});

describe("debit atomicity", () => {
  it("never spends more than the pack, whatever the interleaving", () => {
    setup(5);
    const results = Array.from({ length: 20 }, (_, i) =>
      debitCredit(db, { offerId: OFFER, orderId: ORDER, credits: 5, nonce: i.toString(16).padStart(32, "0"), product: "tutor", now: T0 }),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(5);
    expect(db.select().from(schema.aiUsage).where(eq(schema.aiUsage.orderId, ORDER)).get()!.used).toBe(5);
  });
});

describe("Overpay parsing", () => {
  it("reads description and charged_cents from a JSON string", () => {
    const o = unwrapOrder({
      data: {
        order: {
          id: "ord1",
          fulfillment_status: "delivered",
          delivered_content: JSON.stringify({ error: false, description: " Hi ", charged_cents: 0.3, model: "m" }),
        },
      },
    });
    expect(parseDelivered(o)).toEqual({ answer: "Hi", chargedCents: 0.3, model: "m" });
  });
  it("falls back to the order's charged_cents and throws on error content", () => {
    expect(parseDelivered({ delivered_content: { description: "x" }, charged_cents: "1.5" }).chargedCents).toBe(1.5);
    expect(() => parseDelivered({ delivered_content: JSON.stringify({ error: true, reason_code: "bad" }) })).toThrow(OverpayError);
    expect(() => parseDelivered({ delivered_content: "{}" })).toThrow(OverpayError);
  });
  it("creates an order, polls until delivered and sends the token only in the header", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const replies = [
      { data: { order_id: "o1", fulfillment_status: "pending" } },
      { data: { id: "o1", fulfillment_status: "processing" } },
      { data: { id: "o1", fulfillment_status: "delivered", delivered_content: JSON.stringify({ description: "ok", charged_cents: 0.2 }) } },
    ];
    const fetchImpl = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify(replies.shift()), { status: 200 });
    }) as unknown as typeof fetch;
    const r = await runInference({ token: "tok", model: "m" }, "hello", { fetchImpl, sleep: async () => {} });
    expect(r).toMatchObject({ answer: "ok", chargedCents: 0.2 });
    expect(calls).toHaveLength(3);
    const body = JSON.parse(calls[0].init.body as string);
    expect(body).toMatchObject({ listing_id: "7d695e95-6c9c-5a26-a685-57fec7f8bfad", pay: "merchant_credits" });
    expect(JSON.parse(body.buyer_note)).toEqual({ model: "m", prompt: "hello" });
    expect(calls[2].url).toMatch(/\/orders\/o1$/);
    expect((calls[0].init.headers as Record<string, string>).authorization).toBe("Bearer tok");
  });
  it("throws on failed orders and HTTP errors", async () => {
    const f1 = (async () => new Response(JSON.stringify({ order_id: "o", fulfillment_status: "failed" }))) as unknown as typeof fetch;
    await expect(runInference(CFG, "p", { fetchImpl: f1 })).rejects.toMatchObject({ code: "failed" });
    const f2 = (async () => new Response("{}", { status: 401 })) as unknown as typeof fetch;
    await expect(runInference(CFG, "p", { fetchImpl: f2 })).rejects.toMatchObject({ code: "http" });
  });
  it("config is null without a token", () => {
    expect(overpayConfig({})).toBeNull();
    expect(overpayConfig({ OVERPAY_TOKEN: "t" })?.model).toBe("~anthropic/claude-haiku-latest");
  });
});

describe("economics and prompts", () => {
  it("computes margin per request", () => {
    const e = computeEconomics({ priceKzt: 1000, credits: 20, avgCostCents: 0.2, requests: 3, usdKzt: 500 });
    expect(e.priceKztPerCredit).toBe(50);
    expect(e.costKztPerRequest).toBeCloseTo(1);
    expect(e.marginPct).toBeCloseTo(98);
  });
  it("translation prompt names the target language", () => {
    expect(buildPrompt({ product: "translate", text: "hi", target: "kk" }, null)).toContain("Kazakh");
  });
});
