// POST /api/account/logout: ends this session on the server too (the row is deleted), then clears the cookie.
import { NextResponse } from "next/server";
import { endSession } from "@/app/account/_lib/server";
import { NO_STORE, clearSession, sameOriginJson, sessionToken } from "@/app/account/_lib/http";

export async function POST(req: Request) {
  const bad = sameOriginJson(req, { json: false });
  if (bad) return bad;
  endSession(await sessionToken());
  return clearSession(NextResponse.json({ ok: true }, { headers: NO_STORE }), req);
}
