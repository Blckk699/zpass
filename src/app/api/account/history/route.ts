// POST /api/account/history { orderIds } → public facts of those orders (status, amount, dates, check-in) for the
// history list the browser builds from its decrypted passes. One DB read, no wallet sync. Signed-in accounts only.
import { history } from "@/app/account/_lib/server";
import { NO_STORE, currentAccount, errorResponse, rateLimited, readJson, sameOriginJson } from "@/app/account/_lib/http";

export async function POST(req: Request) {
  const bad = sameOriginJson(req);
  if (bad) return bad;
  const acc = await currentAccount();
  if (!acc) return Response.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
  const rl = rateLimited("api", acc.id);
  if (rl) return rl;
  try {
    const body = await readJson(req, 32 * 1024);
    return Response.json({ orders: history(body.orderIds) }, { headers: NO_STORE });
  } catch (e) {
    return errorResponse(e, "history");
  }
}
