// /api/account/vault — the encrypted pass list. GET → { vault, version }. PUT { vault, baseVersion } → { version }
// or 409 when another device wrote first (the browser merges and retries). The server cannot read the vault.
import { getVault, putVault, VAULT_MAX } from "@/app/account/_lib/server";
import { NO_STORE, currentAccount, errorResponse, rateLimited, readJson, sameOriginJson } from "@/app/account/_lib/http";

export async function GET() {
  const acc = await currentAccount();
  if (!acc) return Response.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
  try {
    return Response.json(getVault(acc.id), { headers: NO_STORE });
  } catch (e) {
    return errorResponse(e, "getVault");
  }
}

export async function PUT(req: Request) {
  const bad = sameOriginJson(req);
  if (bad) return bad;
  const acc = await currentAccount();
  if (!acc) return Response.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
  const rl = rateLimited("api", acc.id);
  if (rl) return rl;
  try {
    const body = await readJson(req, VAULT_MAX + 1024);
    return Response.json(putVault(acc.id, body.vault, body.baseVersion), { headers: NO_STORE });
  } catch (e) {
    return errorResponse(e, "putVault");
  }
}
