// GET /api/memberships/:orderId → { offerId, validityDays, validFrom, validUntil, active, payments } (#41).
// 404 when the order is unknown or its offer is not a membership. Validity covers every paid order of the pass key.
import { membershipView } from "@/lib/membership";

export async function GET(_req: Request, ctx: RouteContext<"/api/memberships/[orderId]">) {
  const { orderId } = await ctx.params;
  const v = membershipView(orderId);
  const headers = { "Cache-Control": "no-store" };
  if (!v) return Response.json({ error: "not_found" }, { status: 404, headers });
  return Response.json(v, { headers });
}
