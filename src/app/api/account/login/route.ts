// POST /api/account/login { nickname, authKey } → { accountId, nickname, wrappedMaster, vault, vaultVersion } + session.
// The browser unwraps the master key and decrypts the vault itself. Same error for "no such nickname" and "wrong
// password"; limited per IP and per nickname against online guessing.
import { NextResponse } from "next/server";
import { validateNickname } from "@/app/account/_lib/crypto";
import { login } from "@/app/account/_lib/server";
import { NO_STORE, errorResponse, ipOf, rateLimited, readJson, sameOriginJson, withSession } from "@/app/account/_lib/http";

export async function POST(req: Request) {
  const bad = sameOriginJson(req);
  if (bad) return bad;
  const rl = rateLimited("loginIp", ipOf(req));
  if (rl) return rl;
  try {
    const body = await readJson(req);
    const nick = validateNickname(body.nickname);
    const rn = rateLimited("loginNick", nick ?? "-");
    if (rn) return rn;
    const u = login(body);
    const res = NextResponse.json(
      { accountId: u.accountId, nickname: u.nickname, wrappedMaster: u.wrappedMaster, vault: u.vault, vaultVersion: u.vaultVersion },
      { headers: NO_STORE },
    );
    return withSession(res, u.session, req);
  } catch (e) {
    return errorResponse(e, "login");
  }
}
