import { getTranslations } from "next-intl/server";
import { offerValidityDays } from "@/lib/membership";

/** Offer page line for memberships (#41). Renders nothing for one-off offers. */
export async function MembershipNote({ offerId }: { offerId: string }) {
  const days = offerValidityDays(offerId);
  if (!days) return null;
  const t = await getTranslations("membership");
  return (
    <div className="flex flex-col gap-2">
      <span className="zp-tag self-start">{t("pass.title")}</span>
      <p className="text-body text-text-muted">{t("slot.note", { days })}</p>
    </div>
  );
}
