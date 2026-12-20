// Shared helpers for the organizer onboarding routes (ticket #10).
import { createRateLimiter } from "@/lib/challenges";
import { clientIp } from "@/app/api/challenges/rate-limit";
import { ORG_COOKIE } from "@/lib/session";
import { OnboardingError } from "./organizer";
import { readJsonBody } from "@/lib/body";

export const noStore = { "cache-control": "no-store" };

const g = globalThis as unknown as { __zpassOnboardingLimit?: (key: string) => boolean };
// Creating organizers and registering wallets costs zecd resources: 5 per IP per 10 minutes.
g.__zpassOnboardingLimit ??= createRateLimiter(5, 10 * 60_000);

export function limited(req: Request): Response | null {
  if (g.__zpassOnboardingLimit!(clientIp(req))) return null;
  return Response.json({ error: "rate_limited" }, { status: 429, headers: { ...noStore, "Retry-After": "600" } });
}

export function sessionCookie(token: string, secure: boolean) {
  return { name: ORG_COOKIE, value: token, path: "/", httpOnly: true, sameSite: "lax" as const, maxAge: 60 * 60 * 24 * 30, secure };
}

export function isHttps(req: Request): boolean {
  return new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await readJsonBody(req);
    if (b && typeof b === "object") return b as Record<string, unknown>;
  } catch {}
  throw new OnboardingError("bad_request");
}

export function errorResponse(e: unknown, where: string): Response {
  if (e instanceof OnboardingError) return Response.json({ error: e.code }, { status: e.status, headers: noStore });
  // Never log request bodies here: they contain UFVKs.
  console.error(`${where} failed:`, e instanceof Error ? e.name : "error");
  return Response.json({ error: "internal" }, { status: 500, headers: noStore });
}
