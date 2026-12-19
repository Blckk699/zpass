import { getTranslations } from "next-intl/server";
import { BuyButton } from "./BuyButton";
import type { OfferPublic } from "./types";

// Placeholder: ticket #7 owns this file from here on.
export async function CourseSlot({ offer }: { offer: OfferPublic }) {
  const t = await getTranslations("offer");
  return <BuyButton offerId={offer.id} label={t("buyCourse")} />;
}
