// GET /api/challenges/:id → { status, rejectReason?, fingerprint?, purpose, offerId, expiresAt }
import { getChallengeView } from "@/lib/challenges";

export async function GET(_req: Request, ctx: RouteContext<"/api/challenges/[id]">) {
  const { id } = await ctx.params;
  const v = getChallengeView(id);
  if (!v) return Response.json({ error: "not_found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  return Response.json(
    {
      status: v.status,
      rejectReason: v.rejectReason,
      fingerprint: v.fingerprint,
      validUntil: v.validUntil,
      purpose: v.purpose,
      offerId: v.offerId,
      expiresAt: v.expiresAt,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
