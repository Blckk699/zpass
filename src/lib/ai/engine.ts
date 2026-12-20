// ZPass AI engine (#38). Server-only.
// Flow of one request: shape check → clock window → load the pass (order) → verify the pass-key signature →
// rate limit per pass → ONE SQLite transaction (nonce insert = replay guard, conditional debit `used < credits`)
// → Overpay call → mark ok with the charged cost, or refund the credit if the call failed.
// Privacy: ai_requests stores no order id and no prompt; nothing here logs prompts or pass ids.
import { and, eq, sql } from "drizzle-orm";
import { getDb, schema, type DB } from "../../db";
import { createRateLimiter } from "../challenges";
import { fingerprint } from "../protocol";
import { overpayConfig, runInference, type InferenceResult, type OverpayConfig } from "./overpay";
import { buildPrompt } from "./prompts";
import { AI_CLOCK_SKEW_MS, parseSignedRequest, verifyAiRequest, type AiProduct } from "./protocol";

export type AiErrorCode =
  | "bad_request"
  | "unknown_offer"
  | "not_configured"
  | "stale"
  | "unknown_order"
  | "not_paid"
  | "bad_signature"
  | "replay"
  | "no_credits"
  | "rate_limited"
  | "upstream";

const STATUS: Record<AiErrorCode, number> = {
  bad_request: 400,
  unknown_offer: 404,
  not_configured: 503,
  stale: 400,
  unknown_order: 404,
  not_paid: 402,
  bad_signature: 401,
  replay: 409,
  no_credits: 402,
  rate_limited: 429,
  upstream: 502,
};
export const aiErrorStatus = (c: AiErrorCode) => STATUS[c];

export type AiResult =
  | { ok: true; answer: string; remaining: number; credits: number; chargedCents: number | null }
  | { ok: false; error: AiErrorCode; remaining?: number };

export interface AiDeps {
  db?: DB;
  now?: () => number;
  config?: OverpayConfig | null;
  infer?: (cfg: OverpayConfig, prompt: string) => Promise<InferenceResult>;
  allow?: (key: string) => boolean;
}

/** 6 requests per pass per minute (in-memory, per process). */
const g = globalThis as unknown as { __zpassAiLimit?: (k: string) => boolean };
const defaultAllow = (k: string) => (g.__zpassAiLimit ??= createRateLimiter(6, 60_000))(k);

export function loadAiOffer(offerId: string, db: DB = getDb()) {
  const o = db.select().from(schema.offers).where(eq(schema.offers.id, offerId)).get();
  return o && o.type === "ai" && o.aiCredits && o.aiCredits > 0 ? o : null;
}

/** Credits left on one pass of an ai offer (credits - used). */
export function remainingCredits(db: DB, orderId: string, credits: number): number {
  const row = db.select({ used: schema.aiUsage.used }).from(schema.aiUsage).where(eq(schema.aiUsage.orderId, orderId)).get();
  return Math.max(0, credits - (row?.used ?? 0));
}

/**
 * Atomic debit: inserts the nonce (replay guard) and spends one credit, or neither.
 * Returns the remaining balance after the debit, or the reason it was refused.
 */
export function debitCredit(
  db: DB,
  p: { offerId: string; orderId: string; credits: number; nonce: string; product: AiProduct; now: number },
): { ok: true; remaining: number } | { ok: false; error: "replay" | "no_credits"; remaining: number } {
  return db.transaction((tx) => {
    const ins = tx
      .insert(schema.aiRequests)
      .values({ nonce: p.nonce, offerId: p.offerId, product: p.product, status: "pending", createdAt: p.now })
      .onConflictDoNothing()
      .run();
    if (ins.changes === 0) return { ok: false as const, error: "replay" as const, remaining: remainingCredits(tx as unknown as DB, p.orderId, p.credits) };
    tx.insert(schema.aiUsage).values({ orderId: p.orderId, used: 0 }).onConflictDoNothing().run();
    const upd = tx
      .update(schema.aiUsage)
      .set({ used: sql`${schema.aiUsage.used} + 1` })
      .where(and(eq(schema.aiUsage.orderId, p.orderId), sql`${schema.aiUsage.used} < ${p.credits}`))
      .run();
    if (upd.changes === 0) {
      // Keep the nonce burned (it was signed for this request), but mark it failed so economics skip it.
      tx.update(schema.aiRequests).set({ status: "failed" }).where(eq(schema.aiRequests.nonce, p.nonce)).run();
      return { ok: false as const, error: "no_credits" as const, remaining: 0 };
    }
    return { ok: true as const, remaining: remainingCredits(tx as unknown as DB, p.orderId, p.credits) };
  });
}

/** Gives the credit back after a failed upstream call. */
export function refundCredit(db: DB, orderId: string, nonce: string) {
  db.transaction((tx) => {
    tx.update(schema.aiUsage)
      .set({ used: sql`max(${schema.aiUsage.used} - 1, 0)` })
      .where(eq(schema.aiUsage.orderId, orderId))
      .run();
    tx.update(schema.aiRequests).set({ status: "failed" }).where(eq(schema.aiRequests.nonce, nonce)).run();
  });
}

export async function handleAiRequest(offerId: string, rawBody: unknown, deps: AiDeps = {}): Promise<AiResult> {
  const db = deps.db ?? getDb();
  const now = (deps.now ?? Date.now)();
  const offer = loadAiOffer(offerId, db);
  if (!offer) return { ok: false, error: "unknown_offer" };
  const cfg = deps.config !== undefined ? deps.config : overpayConfig();
  if (!cfg) return { ok: false, error: "not_configured" };

  const req = parseSignedRequest(rawBody);
  if (!req) return { ok: false, error: "bad_request" };
  if (Math.abs(now - req.ts) > AI_CLOCK_SKEW_MS) return { ok: false, error: "stale" };

  const order = db.select().from(schema.orders).where(eq(schema.orders.id, req.orderId)).get();
  if (!order || order.offerId !== offer.id) return { ok: false, error: "unknown_order" };
  if (!(await verifyAiRequest(order.pubkey, offer.id, req))) return { ok: false, error: "bad_signature" };
  if (order.status !== "paid") return { ok: false, error: "not_paid" };
  // Rate-limit key: the pass fingerprint, never logged.
  if (!(deps.allow ?? defaultAllow)(`ai:${fingerprint(order.pubkey)}`)) return { ok: false, error: "rate_limited" };

  const credits = offer.aiCredits!;
  const debit = debitCredit(db, { offerId: offer.id, orderId: order.id, credits, nonce: req.nonce, product: req.product, now });
  if (!debit.ok) return { ok: false, error: debit.error, remaining: debit.remaining };

  let result: InferenceResult;
  try {
    result = await (deps.infer ?? runInference)(cfg, buildPrompt(req, offer.contentMd));
  } catch (e) {
    refundCredit(db, order.id, req.nonce);
    // Error class only: no prompt, no pass id.
    console.warn(`[ai] upstream error: ${e instanceof Error ? e.message : "unknown"}`);
    return { ok: false, error: "upstream", remaining: remainingCredits(db, order.id, credits) };
  }
  db.update(schema.aiRequests)
    .set({ status: "ok", chargedCents: result.chargedCents })
    .where(eq(schema.aiRequests.nonce, req.nonce))
    .run();
  return { ok: true, answer: result.answer, remaining: debit.remaining, credits, chargedCents: result.chargedCents };
}

/** Balance of a pass (public: the order id is the buyer's own secret-ish handle, and this shows nothing else). */
export function passBalance(offerId: string, orderId: string, db: DB = getDb()) {
  const offer = loadAiOffer(offerId, db);
  if (!offer || !/^[0-9a-f]{32}$/.test(orderId)) return null;
  const order = db.select().from(schema.orders).where(eq(schema.orders.id, orderId)).get();
  if (!order || order.offerId !== offer.id) return null;
  return { status: order.status, credits: offer.aiCredits!, remaining: remainingCredits(db, order.id, offer.aiCredits!) };
}

export interface Economics {
  priceKzt: number;
  credits: number;
  priceKztPerCredit: number;
  /** Average Overpay charge per successful request, US cents. Null until the first one. */
  avgCostCents: number | null;
  requests: number;
  usdKzt: number;
  costKztPerRequest: number | null;
  marginKztPerRequest: number | null;
  marginPct: number | null;
  /** Cost of a whole pack if every credit is used. */
  packCostKzt: number | null;
}

/** Pure unit-economics math (shown on the page). */
export function computeEconomics(p: { priceKzt: number; credits: number; avgCostCents: number | null; requests: number; usdKzt: number }): Economics {
  const perCredit = p.priceKzt / p.credits;
  const cost = p.avgCostCents == null ? null : (p.avgCostCents / 100) * p.usdKzt;
  return {
    ...p,
    priceKztPerCredit: perCredit,
    costKztPerRequest: cost,
    marginKztPerRequest: cost == null ? null : perCredit - cost,
    marginPct: cost == null ? null : ((perCredit - cost) / perCredit) * 100,
    packCostKzt: cost == null ? null : cost * p.credits,
  };
}

export function usdKzt(env: Record<string, string | undefined> = process.env): number {
  const v = Number(env.ZPASS_USD_KZT);
  return v > 0 && Number.isFinite(v) ? v : 500;
}

export function offerEconomics(offerId: string, db: DB = getDb()): Economics | null {
  const offer = loadAiOffer(offerId, db);
  if (!offer || !offer.priceKzt) return null;
  const row = db
    .select({ n: sql<number>`count(*)`, avg: sql<number | null>`avg(${schema.aiRequests.chargedCents})` })
    .from(schema.aiRequests)
    .where(and(eq(schema.aiRequests.offerId, offer.id), eq(schema.aiRequests.status, "ok")))
    .get();
  return computeEconomics({
    priceKzt: offer.priceKzt,
    credits: offer.aiCredits!,
    avgCostCents: row?.avg ?? null,
    requests: row?.n ?? 0,
    usdKzt: usdKzt(),
  });
}
