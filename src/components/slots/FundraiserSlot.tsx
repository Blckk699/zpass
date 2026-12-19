import { FundraiserDonate } from "./FundraiserDonate";
import type { OfferPublic } from "./types";

// Placeholder: ticket #8 owns this file from here on.
export function FundraiserSlot({ offer }: { offer: OfferPublic }) {
  return <FundraiserDonate offerId={offer.id} />;
}
