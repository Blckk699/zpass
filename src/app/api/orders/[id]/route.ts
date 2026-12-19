// GET /api/orders/:id → public order view. Triggers a lazy sync of the organizer wallet if the last one is > 5 s old.
import type { NextRequest } from "next/server";
import { loadOrder, toPublic } from "@/lib/orders";
import { syncIfStale } from "@/lib/sync";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/orders/[id]">) {
  const { id } = await ctx.params;
  const before = loadOrder(id);
  if (!before) return Response.json({ error: "unknown_order" }, { status: 404 });
  if (before.order.status !== "paid") await syncIfStale(before.offer.organizerId, 5000);
  const rec = loadOrder(id) ?? before;
  return Response.json(toPublic(rec), { headers: { "cache-control": "no-store" } });
}
