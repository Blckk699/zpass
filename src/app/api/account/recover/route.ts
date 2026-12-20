// POST /api/account/recover { nickname, recoveryAuth, authKey, wrappedMaster } — "forgot password".
// The seed-derived recovery key proves ownership; the new password re-wraps the same master key. Ends all sessions.
import { NextResponse } from "next/server";
import { validateNickname } from "@/app/account/_lib/crypto";
import { recover } from "@/app/account/_lib/server";
import { NO_STORE, errorResponse, ipOf, rateLimited, readJson, sameOriginJson, withSession } from "@/app/account/_lib/http";

export async function POST(req: Request) {
  const bad = sameOriginJson(req);
  if (bad) return bad;
  const rl = rateLimited("loginIp", ipOf(req));
  if (rl) return rl;
  try {
    const body = await readJson(req);
    const rn = rateLimited("loginNick", validateNickname(body.nickname) ?? "-");
    if (rn) return rn;
    const u = recover(body);
    const res = NextResponse.json(
      { accountId: u.accountId, nickname: u.nickname, wrappedMaster: u.wrappedMaster, vault: u.vault, vaultVersion: u.vaultVersion },
      { headers: NO_STORE },
    );
    return withSession(res, u.session, req);
  } catch (e) {
    return errorResponse(e, "recover");
  }
}
