// GET /api/tg/requests/:id → public request view (shares by short id). Lazily syncs the requester's wallet.
import { getDb } from "@/db";
import { getRequestView, loadRequest, syncSharesIfStale } from "@/lib/tg/requests";
import { Zecd } from "@/lib/zecd";

export async function GET(_req: Request, ctx: RouteContext<"/api/tg/requests/[id]">) {
  const { id } = await ctx.params;
  const db = getDb();
  const rec = loadRequest(db, id);
  if (!rec) return Response.json({ error: "not_found" }, { status: 404 });
  if (rec.slots.some((s) => s.address && s.status !== "paid")) await syncSharesIfStale(db, rec.request.organizerId, new Zecd());
  return Response.json(getRequestView(db, id), { headers: { "Cache-Control": "no-store" } });
}
