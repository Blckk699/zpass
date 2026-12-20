// PUT /api/spends/:txid/:outindex { offerId: string | null, label: string | null } — organizer only (ticket #9).
// Attaches one of the organizer's own spends to one of their fundraisers and labels it (≤ 140 chars).
import { guardWrite } from "@/lib/http-guard";
import { getDb } from "@/db";
import { getOrganizer } from "@/lib/session";
import { parseSpendUpdate, SpendError, updateSpend } from "../../spends";
import { readJsonBody } from "@/lib/body";

const noStore = { "cache-control": "no-store" };

export async function PUT(request: Request, ctx: RouteContext<"/api/spends/[txid]/[outindex]">) {
  const blocked = guardWrite(request);
  if (blocked) return blocked;
  const org = await getOrganizer();
  if (!org) return Response.json({ error: "unauthorized" }, { status: 401, headers: noStore });

  const { txid, outindex } = await ctx.params;
  const idx = Number(outindex);
  if (!/^[0-9a-f]{64}$/i.test(txid) || !Number.isInteger(idx) || idx < 0) {
    return Response.json({ error: "not_found" }, { status: 404, headers: noStore });
  }

  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400, headers: noStore });
  }

  try {
    const spend = updateSpend(getDb(), org.id, txid.toLowerCase(), idx, parseSpendUpdate(body));
    return Response.json(spend, { headers: noStore });
  } catch (e) {
    if (e instanceof SpendError) return Response.json({ error: e.code }, { status: e.status, headers: noStore });
    console.error("updateSpend failed:", e instanceof Error ? e.message : e);
    return Response.json({ error: "internal" }, { status: 500, headers: noStore });
  }
}
