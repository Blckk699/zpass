import { getTranslations } from "next-intl/server";
import type { OfferPublic } from "./types";

// Placeholder: ticket #9 owns this file from here on.
export async function SpendingSlot({ offer }: { offer: OfferPublic }) {
  void offer;
  const t = await getTranslations("offer");
  return <p className="text-sm text-muted">{t("spendingEmpty")}</p>;
}
