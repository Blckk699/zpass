// Shared in-memory limits for the challenge endpoints (30 requests / minute / IP). IPs are never logged.
import { createRateLimiter } from "@/lib/challenges";

const g = globalThis as unknown as { __zpassChallengeLimits?: Record<string, (key: string) => boolean> };
g.__zpassChallengeLimits ??= {
  create: createRateLimiter(30, 60_000),
  respond: createRateLimiter(30, 60_000),
};

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

export function limited(bucket: "create" | "respond", req: Request): Response | null {
  if (g.__zpassChallengeLimits![bucket](clientIp(req))) return null;
  return Response.json({ ok: false, error: "rate_limited" }, { status: 429, headers: { "Retry-After": "60" } });
}
