// In-memory limits for the Telegram endpoints (per IP, per process). IPs are never logged.
import { createRateLimiter } from "@/lib/challenges";
import { clientIp } from "@/app/api/challenges/rate-limit";

const g = globalThis as unknown as { __zpassTgLimits?: Record<"join" | "claim", (key: string) => boolean> };
g.__zpassTgLimits ??= { join: createRateLimiter(30, 60_000), claim: createRateLimiter(20, 60_000) };

export function tgLimited(bucket: "join" | "claim", req: Request): Response | null {
  if (g.__zpassTgLimits![bucket](clientIp(req))) return null;
  return Response.json({ ok: false, error: "rate_limited" }, { status: 429, headers: { "Retry-After": "60" } });
}
