// Overpay inference client (#38). Server-only. Docs: https://overpay.com/docs/services/inference
// POST /api/v1/orders with the inference listing and a JSON buyer_note {model, prompt}, paid from merchant
// credits; then poll GET /api/v1/orders/<id> until fulfillment_status is final. delivered_content is a JSON
// string whose `description` is the answer; `charged_cents` is what the call cost us.
// The token never leaves the server and nothing here logs prompts.

export const OVERPAY_BASE = "https://overpay.com/api/v1";
export const INFERENCE_LISTING_ID = "7d695e95-6c9c-5a26-a685-57fec7f8bfad";
export const DEFAULT_MODEL = "~anthropic/claude-haiku-latest";
const FAILED = new Set(["failed", "cancelled", "canceled", "rejected", "refunded", "expired"]);

export interface OverpayConfig {
  token: string;
  model: string;
  authorizationCents?: number;
}

/** Reads OVERPAY_TOKEN / OVERPAY_MODEL / OVERPAY_AUTH_CENTS. Null when the key is not set ("AI not configured"). */
export function overpayConfig(env: Record<string, string | undefined> = process.env): OverpayConfig | null {
  const token = env.OVERPAY_TOKEN?.trim();
  if (!token) return null;
  const auth = Number(env.OVERPAY_AUTH_CENTS);
  return {
    token,
    model: env.OVERPAY_MODEL?.trim() || DEFAULT_MODEL,
    ...(Number.isInteger(auth) && auth > 0 ? { authorizationCents: auth } : {}),
  };
}

export interface InferenceResult {
  answer: string;
  chargedCents: number | null;
  model?: string;
}

export class OverpayError extends Error {
  constructor(
    public code: "http" | "failed" | "timeout" | "bad_response",
    message: string,
  ) {
    super(message);
  }
}

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => !!v && typeof v === "object" && !Array.isArray(v);

/** The order object, whether the API wraps it in `data` and/or `order` or not. */
export function unwrapOrder(body: unknown): Json {
  let o: unknown = body;
  if (isObj(o) && isObj(o.data)) o = o.data;
  if (isObj(o) && isObj(o.order)) o = { ...o, ...o.order };
  if (!isObj(o)) throw new OverpayError("bad_response", "not an object");
  return o;
}

export function orderIdOf(o: Json): string | null {
  for (const k of ["order_id", "id"]) if (typeof o[k] === "string" && o[k]) return o[k] as string;
  return null;
}

export function statusOf(o: Json): string {
  const s = o.fulfillment_status ?? o.status;
  return typeof s === "string" ? s.toLowerCase() : "";
}

function num(v: unknown): number | null {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

/** Parses a delivered order into the answer and its cost. Throws OverpayError if the content is an error. */
export function parseDelivered(o: Json): InferenceResult {
  let c: unknown = o.delivered_content;
  if (typeof c === "string") {
    try {
      c = JSON.parse(c);
    } catch {
      // Plain text content: take it as the answer.
      c = { description: c };
    }
  }
  if (!isObj(c)) throw new OverpayError("bad_response", "no delivered_content");
  if (c.error === true || (typeof c.error === "string" && c.error)) {
    throw new OverpayError("failed", typeof c.reason_code === "string" ? c.reason_code : "model error");
  }
  const answer = typeof c.description === "string" ? c.description.trim() : "";
  if (!answer) throw new OverpayError("bad_response", "empty answer");
  return {
    answer,
    chargedCents: num(c.charged_cents) ?? num(o.charged_cents),
    model: typeof c.model === "string" ? c.model : undefined,
  };
}

export interface OverpayDeps {
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  pollMs?: number;
  timeoutMs?: number;
  now?: () => number;
}

export async function runInference(cfg: OverpayConfig, prompt: string, deps: OverpayDeps = {}): Promise<InferenceResult> {
  const f = deps.fetchImpl ?? fetch;
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const now = deps.now ?? Date.now;
  const deadline = now() + (deps.timeoutMs ?? 90_000);
  const headers = { authorization: `Bearer ${cfg.token}`, "content-type": "application/json", accept: "application/json" };

  const call = async (url: string, init: RequestInit): Promise<Json> => {
    const res = await f(url, { ...init, headers, cache: "no-store", signal: AbortSignal.timeout(20_000) });
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new OverpayError("http", `Overpay HTTP ${res.status}`);
    return unwrapOrder(body);
  };

  let o = await call(`${OVERPAY_BASE}/orders`, {
    method: "POST",
    body: JSON.stringify({
      listing_id: INFERENCE_LISTING_ID,
      buyer_note: JSON.stringify({ model: cfg.model, prompt }),
      pay: "merchant_credits",
      ...(cfg.authorizationCents ? { authorization_cents: cfg.authorizationCents } : {}),
    }),
  });
  const id = orderIdOf(o);
  if (!id) throw new OverpayError("bad_response", "no order id");

  for (;;) {
    const s = statusOf(o);
    if (s === "delivered" || (s === "" && o.delivered_content != null)) return parseDelivered(o);
    if (FAILED.has(s)) throw new OverpayError("failed", `order ${s}`);
    if (now() > deadline) throw new OverpayError("timeout", "Overpay order did not finish in time");
    await sleep(deps.pollMs ?? 1000);
    o = await call(`${OVERPAY_BASE}/orders/${encodeURIComponent(id)}`, { method: "GET" });
  }
}
