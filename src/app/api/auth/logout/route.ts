// POST /api/auth/logout — end the organizer session: the server-side row is deleted, then the cookies (#64).
// Same-origin only (it is a plain form post from the dashboard, so no JSON requirement).
import { NextResponse } from "next/server";
import { guardWrite, isHttps } from "@/lib/http-guard";
import { clearOrgCookies, endOrgSession, orgSessionToken } from "@/lib/session";

export async function POST(req: Request) {
  const bad = guardWrite(req, { json: false });
  if (bad) return bad;
  endOrgSession(await orgSessionToken());
  return clearOrgCookies(new NextResponse(null, { status: 303, headers: { Location: "/login" } }), isHttps(req));
}
