// GET /api/ai/:offerId/balance?orderId=… → { status, credits, remaining } of one pass (#38).
import { passBalance } from "@/lib/ai/engine";

export async function GET(req: Request, ctx: RouteContext<"/api/ai/[offerId]/balance">) {
  const { offerId } = await ctx.params;
  const orderId = new URL(req.url).searchParams.get("orderId") ?? "";
  const b = passBalance(offerId, orderId);
  if (!b) return Response.json({ error: "unknown_order" }, { status: 404 });
  return Response.json(b, { headers: { "cache-control": "no-store" } });
}
