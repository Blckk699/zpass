import { getDb } from "@/db";
import { getKztPerZec } from "@/lib/rates";
import { buildFeed } from "@/app/api/fundraisers/feed";
import { FundraiserDonate } from "./FundraiserDonate";
import type { OfferPublic } from "./types";

// Fundraiser slot (ticket #8): progress, donate form and the public donation feed.
// The first render uses the DB as is; the client then refreshes from /api/fundraisers/:id/feed (which syncs the wallet).
export async function FundraiserSlot({ offer }: { offer: OfferPublic }) {
  const initial = await buildFeed(getDb(), offer.id, { rate: () => getKztPerZec() });
  return <FundraiserDonate offerId={offer.id} offerTitle={offer.title} initial={initial} />;
}
