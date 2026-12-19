// Course offer slot (ticket #7): buy, or prove an existing pass to open the course.
import Link from "next/link";
import { cookies } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { ACCESS_COOKIE, hasAccess } from "@/lib/challenges";
import { formatKzt } from "@/components/shell/format";
import { BuyCourseButton } from "@/app/course/_components/BuyCourseButton";
import { OpenCourseButton } from "@/app/course/_components/OpenCourseButton";
import type { OfferPublic } from "./types";

export async function CourseSlot({ offer }: { offer: OfferPublic }) {
  const t = await getTranslations("course");
  const locale = await getLocale();
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;

  if (hasAccess(offer.id, token)) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted">{t("slot.haveAccess")}</p>
        <Link href={`/course/${offer.id}`} className="btn-primary w-full sm:w-auto sm:self-start">{t("goToCourse")}</Link>
      </div>
    );
  }

  const label = offer.priceKzt != null ? t("slot.buyFor", { price: formatKzt(offer.priceKzt, locale) }) : t("slot.buy");
  return (
    <div className="flex flex-col gap-4">
      <BuyCourseButton offerId={offer.id} offerTitle={offer.title} label={label} />
      <div className="border-t border-border pt-4">
        <p className="mb-2 text-sm text-muted">{t("slot.havePass")}</p>
        <OpenCourseButton offerId={offer.id} />
      </div>
    </div>
  );
}
