import { getTranslations } from "next-intl/server";
import { seatsLeft } from "@/app/check/_lib/events";
import { MembershipNote } from "@/components/membership/MembershipNote";
import { BuyButton } from "./BuyButton";
import { GiftBuyButton } from "@/app/gift/_components/GiftBuyButton";
import type { OfferPublic } from "./types";

// Ticket #6 (README Offer-Event, Offer-Event-SoldOut): seats left as one quiet line (no bar), one buy button.
// The shell renders the type, title, facts and the price (PriceBlock), so the button does not repeat it.
// Not a sticky BuyBar: the slot sits inside the shell's aside, which would bound a sticky bar to itself.
export async function EventSlot({ offer }: { offer: OfferPublic }) {
  const t = await getTranslations("event");
  const to = await getTranslations("offer");
  const membership = offer.validityDays != null && offer.validityDays > 0;
  const left = seatsLeft(offer);
  const soldOut = left === 0;

  if (soldOut) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-title-lg">{t("slot.soldOut")}</p>
        <p className="text-body text-text-muted">
          {offer.capacity != null ? t("slot.soldOutHint", { capacity: offer.capacity }) : t("slot.soldOutHintNoCap")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* A membership has no seats to count down: the stock line is for one-off tickets only. */}
      {!membership && left != null && offer.capacity != null && (
        <p className={`text-body ${left <= 5 ? "text-warning" : "text-text-muted"}`}>
          {t("slot.seatsLeft", { left, capacity: offer.capacity })}
        </p>
      )}
      <BuyButton offerId={offer.id} label={membership ? to("joinMembership", { days: offer.validityDays ?? 0 }) : t("slot.buy")} />
      <MembershipNote offerId={offer.id} />
      <GiftBuyButton offerId={offer.id} offerTitle={offer.title} />
    </div>
  );
}
