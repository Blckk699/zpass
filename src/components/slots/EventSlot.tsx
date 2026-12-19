import { getLocale, getTranslations } from "next-intl/server";
import { formatKzt } from "@/components/shell/format";
import { seatsLeft } from "@/app/check/_lib/events";
import { BuyButton } from "./BuyButton";
import type { OfferPublic } from "./types";

// Ticket #6: seats left, buy button with price, sold-out state. Price and date cards are in the offer page header (#5).
export async function EventSlot({ offer }: { offer: OfferPublic }) {
  const t = await getTranslations("event");
  const locale = await getLocale();
  const left = seatsLeft(offer);
  const soldOut = left === 0;
  const price = offer.priceKzt != null ? formatKzt(offer.priceKzt, locale) : null;
  const pct = offer.capacity && left != null ? Math.round(((offer.capacity - left) / offer.capacity) * 100) : 0;

  return (
    <div>
      {left != null && offer.capacity != null && !soldOut && (
        <p className={`text-sm font-medium tabular-nums ${left <= 5 ? "text-accent-strong" : ""}`}>
          {t("slot.seatsLeft", { left, capacity: offer.capacity })}
        </p>
      )}
      {offer.capacity != null && (
        <div
          className={`${soldOut ? "" : "mt-2 "}h-1.5 overflow-hidden rounded-full bg-border`}
          role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={t("slot.soldLabel")}
        >
          <div className={`h-full rounded-full ${soldOut ? "bg-red-600" : "bg-accent"}`} style={{ width: `${pct}%` }} />
        </div>
      )}
      <div className="mt-4">
        {soldOut ? (
          <div>
            <button type="button" className="btn-primary w-full sm:w-auto" disabled>{t("slot.soldOut")}</button>
            <p className="mt-2 text-sm text-muted">{t("slot.soldOutHint")}</p>
          </div>
        ) : (
          <BuyButton offerId={offer.id} label={price ? t("slot.buyWithPrice", { price }) : t("slot.buy")} />
        )}
      </div>
    </div>
  );
}
