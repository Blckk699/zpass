// /api/account (#37). POST: create (the browser sends verifiable keys, never the password or seed).
// GET: the signed-in account (nickname and vault version only). DELETE: remove it, with the password again.
import { NextResponse } from "next/server";
import { createAccount, deleteAccount } from "@/app/account/_lib/server";
import {
  NO_STORE,
  clearSession,
  currentAccount,
  errorResponse,
  ipOf,
  rateLimited,
  readJson,
  sameOriginJson,
  withSession,
} from "@/app/account/_lib/http";

export async function GET() {
  const acc = await currentAccount();
  if (!acc) return Response.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
  return Response.json(
    { id: acc.id, nickname: acc.nickname, vaultVersion: acc.vaultVersion, vaultUpdatedAt: acc.vaultUpdatedAt, createdAt: acc.createdAt },
    { headers: NO_STORE },
  );
}

export async function POST(req: Request) {
  const bad = sameOriginJson(req);
  if (bad) return bad;
  const rl = rateLimited("create", ipOf(req));
  if (rl) return rl;
  try {
    const u = createAccount(await readJson(req));
    const res = NextResponse.json({ accountId: u.accountId, nickname: u.nickname, vaultVersion: 0 }, { status: 201, headers: NO_STORE });
    return withSession(res, u.session, req);
  } catch (e) {
    return errorResponse(e, "createAccount");
  }
}

export async function DELETE(req: Request) {
  const bad = sameOriginJson(req);
  if (bad) return bad;
  const acc = await currentAccount();
  if (!acc) return Response.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
  const rl = rateLimited("loginNick", acc.nickname);
  if (rl) return rl;
  try {
    const body = await readJson(req);
    deleteAccount(acc.id, body.authKey);
    return clearSession(NextResponse.json({ ok: true }, { headers: NO_STORE }), req);
  } catch (e) {
    return errorResponse(e, "deleteAccount");
  }
}
