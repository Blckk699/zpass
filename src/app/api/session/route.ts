// Organizer sign-in by link (#64).
// GET /api/session?k=… (old links): no longer signs in. Redirects to /login/link#k=… so the token moves into the
//   fragment and the person confirms on a page; the GET itself sets nothing.
// POST /api/session { token } (same-origin JSON, from /login/link): opens a session for that organizer.
import { NextResponse } from "next/server";
import { guardWrite, isHttps } from "@/lib/http-guard";
import { createOrgSession, endOrgSession, loginLinkPath, organizerForLinkToken, orgSessionToken, setOrgCookie } from "@/lib/session";
import { limited } from "@/app/api/organizer/http";
import { readJsonBody } from "@/lib/body";

const NO_STORE = { "cache-control": "no-store" } as const;

export async function GET(req: Request) {
  const k = new URL(req.url).searchParams.get("k") ?? "";
  const to = /^[0-9a-f]{64}$/.test(k) ? loginLinkPath(k) : "/login";
  return new NextResponse(null, { status: 303, headers: { Location: to, "Referrer-Policy": "no-referrer", ...NO_STORE } });
}

export async function POST(req: Request) {
  const bad = guardWrite(req);
  if (bad) return bad;
  const rl = limited(req);
  if (rl) return rl;
  const body = (await readJsonBody(req).catch(() => null)) as { token?: unknown } | null;
  const org = organizerForLinkToken(body?.token);
  if (!org) return Response.json({ error: "bad_link" }, { status: 401, headers: NO_STORE });
  endOrgSession(await orgSessionToken()); // switching accounts on this device: close the previous session
  const s = createOrgSession(org.id);
  return setOrgCookie(NextResponse.json({ ok: true }, { headers: NO_STORE }), s.token, isHttps(req));
}
