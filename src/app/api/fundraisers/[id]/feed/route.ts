// GET /api/fundraisers/:id/feed → public totals + donation feed (amount, day in UTC+5, fingerprint).
// Lazily syncs the organizer wallet if the last sync is older than ~5 s.
import type { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getKztPerZec } from "@/lib/rates";
import { syncIfStale } from "@/lib/sync";
import { buildFeed } from "../../feed";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/fundraisers/[id]/feed">) {
  const { id } = await ctx.params;
  const db = getDb();
  const offer = db
    .select({ organizerId: schema.offers.organizerId, type: schema.offers.type })
    .from(schema.offers)
    .where(eq(schema.offers.id, id))
    .get();
  if (!offer || offer.type !== "fundraiser") return Response.json({ error: "unknown_fundraiser" }, { status: 404 });
  await syncIfStale(offer.organizerId, 5000);
  const feed = await buildFeed(db, id, { rate: () => getKztPerZec() });
  return Response.json(feed, { headers: { "cache-control": "no-store" } });
}
