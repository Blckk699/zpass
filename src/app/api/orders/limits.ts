// #63: in-memory limits for POST /api/orders. Every order costs a fresh wallet address and a DB row, so order
// creation is bounded per client IP and per offer. IPs are never logged or stored.
import { createRateLimiter } from "@/lib/challenges";
import { clientIp } from "@/app/api/challenges/rate-limit";

export const ORDER_LIMITS = {
  perIp: { limit: 10, windowMs: 60_000 },
  perOffer: { limit: 120, windowMs: 60_000 },
} as const;

const g = globalThis as unknown as { __zpassOrderLimits?: { ip: (k: string) => boolean; offer: (k: string) => boolean } };
g.__zpassOrderLimits ??= {
  ip: createRateLimiter(ORDER_LIMITS.perIp.limit, ORDER_LIMITS.perIp.windowMs),
  offer: createRateLimiter(ORDER_LIMITS.perOffer.limit, ORDER_LIMITS.perOffer.windowMs),
};

/** null when allowed, else a 429 response. The offer key is the id or slug as sent (bounded length). */
export function orderLimited(req: Request, offerKey: string): Response | null {
  const l = g.__zpassOrderLimits!;
  const ok = l.ip(clientIp(req)) && l.offer(offerKey.slice(0, 64));
  if (ok) return null;
  return Response.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": "60" } });
}
