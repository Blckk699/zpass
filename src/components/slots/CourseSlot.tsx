// Course offer slot (ticket #7, README "OfferHeader" + Offer-Course): the buy column's one primary, then a quiet
// way in for someone who already holds the pass. The price is shown by the shell above, never in the label.
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { ACCESS_COOKIE, hasAccess } from "@/lib/challenges";
import { ButtonLink } from "@/components/ui/Button";
import { Note } from "@/components/ui/Note";
import { BuyCourseButton } from "@/app/course/_components/BuyCourseButton";
import { OpenCourseButton } from "@/app/course/_components/OpenCourseButton";
import { GiftBuyButton } from "@/app/gift/_components/GiftBuyButton";
import type { OfferPublic } from "./types";

export async function CourseSlot({ offer }: { offer: OfferPublic }) {
  const t = await getTranslations("course");
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;

  if (hasAccess(offer.id, token)) {
    return (
      <div className="flex flex-col gap-3">
        <ButtonLink href={`/course/${offer.id}`} variant="primary" size="lg" block>{t("goToCourse")}</ButtonLink>
        <Note>{t("slot.haveAccess")}</Note>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <BuyCourseButton offerId={offer.id} offerTitle={offer.title} label={t("slot.buy")} />
      <GiftBuyButton offerId={offer.id} offerTitle={offer.title} />
      <div className="flex flex-col gap-1">
        <Note>{t("slot.havePass")}</Note>
        <OpenCourseButton offerId={offer.id} />
      </div>
    </div>
  );
}
