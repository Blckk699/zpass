// HTTP helpers for /api/account/** (#37): same-origin JSON only, small bodies, per-IP and per-nickname limits,
// and the session cookie. Lessons from the security review: no cross-site writes, no token in URLs, hashed tokens.
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createRateLimiter } from "@/lib/challenges";
import { clientIp } from "@/app/api/challenges/rate-limit";
import { AccountError, SESSION_TTL_MS, accountForSession, type Session } from "./server";

export const ACCOUNT_COOKIE = "zpass_acct";
export const NO_STORE = { "cache-control": "no-store" } as const;

const g = globalThis as unknown as { __zpassAccountLimits?: Record<string, (key: string) => boolean> };
g.__zpassAccountLimits ??= {
  create: createRateLimiter(5, 10 * 60_000),
  loginIp: createRateLimiter(20, 10 * 60_000),
  loginNick: createRateLimiter(10, 10 * 60_000),
  api: createRateLimiter(120, 60_000),
};

export function rateLimited(bucket: "create" | "loginIp" | "loginNick" | "api", key: string): Response | null {
  if (g.__zpassAccountLimits![bucket](key)) return null;
  return Response.json({ error: "rate_limited" }, { status: 429, headers: { ...NO_STORE, "Retry-After": "600" } });
}

export const ipOf = clientIp;

/**
 * Cross-site writes are refused: the request must come from this origin (Origin header equal to our host, or
 * Sec-Fetch-Site: same-origin), and carry a JSON body, which plain HTML forms cannot send.
 */
export function sameOriginJson(req: Request, { json = true } = {}): Response | null {
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const origin = req.headers.get("origin");
  const site = req.headers.get("sec-fetch-site");
  let ok = false;
  if (origin) {
    try {
      ok = new URL(origin).host === host;
    } catch {
      ok = false;
    }
  } else {
    ok = site === "same-origin";
  }
  if (site && site !== "same-origin" && site !== "none") ok = false;
  if (!ok) return Response.json({ error: "forbidden" }, { status: 403, headers: NO_STORE });
  if (json && !(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json"))
    return Response.json({ error: "bad_request" }, { status: 415, headers: NO_STORE });
  return null;
}

/** Reads a JSON object body up to `max` bytes (checked on the real body, not only on Content-Length). */
export async function readJson(req: Request, max = 16 * 1024): Promise<Record<string, unknown>> {
  if (Number(req.headers.get("content-length") ?? 0) > max) throw new AccountError("too_large", 413);
  const text = await req.text();
  if (text.length > max) throw new AccountError("too_large", 413);
  try {
    const v = JSON.parse(text);
    if (v && typeof v === "object" && !Array.isArray(v)) return v as Record<string, unknown>;
  } catch {}
  throw new AccountError("bad_request");
}

export function isHttps(req: Request): boolean {
  return new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
}

export function withSession(res: NextResponse, s: Session, req: Request): NextResponse {
  res.cookies.set({
    name: ACCOUNT_COOKIE,
    value: s.token,
    path: "/",
    httpOnly: true,
    sameSite: "strict",
    secure: isHttps(req),
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
  return res;
}

export function clearSession(res: NextResponse, req: Request): NextResponse {
  res.cookies.set({ name: ACCOUNT_COOKIE, value: "", path: "/", httpOnly: true, sameSite: "strict", secure: isHttps(req), maxAge: 0 });
  return res;
}

export async function sessionToken(): Promise<string | undefined> {
  return (await cookies()).get(ACCOUNT_COOKIE)?.value;
}

export async function currentAccount() {
  return accountForSession(await sessionToken());
}

export function errorResponse(e: unknown, where: string): Response {
  if (e instanceof AccountError) return Response.json({ error: e.code }, { status: e.status, headers: NO_STORE });
  // Bodies carry key material: never log them.
  console.error(`${where} failed:`, e instanceof Error ? e.name : "error");
  return Response.json({ error: "internal" }, { status: 500, headers: NO_STORE });
}
