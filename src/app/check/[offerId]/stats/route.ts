// POST /check/:offerId/stats { checkerToken } → { title, startsAt, capacity, sold, admitted }
// Door-screen counter. The token travels in the body (never in a URL), like POST /api/challenges.
import { guardWrite } from "@/lib/http-guard";
import { checkerStats } from "../../_lib/events";

export async function POST(req: Request, ctx: RouteContext<"/check/[offerId]/stats">) {
  const blocked = guardWrite(req);
  if (blocked) return blocked;
  const { offerId } = await ctx.params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const r = checkerStats(offerId, body?.checkerToken);
  const headers = { "Cache-Control": "no-store" };
  if (!r.ok) return Response.json({ error: r.error }, { status: r.error === "forbidden" ? 403 : 404, headers });
  return Response.json(r.stats, { headers });
}
