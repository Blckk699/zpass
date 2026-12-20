import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/Button";
import { Note } from "@/components/ui/Note";
import { Status } from "@/components/ui/Status";
import { getOrganizer } from "@/lib/session";
import { getOwnedEvent } from "@/app/check/_lib/events";
import { CopyLink } from "../CopyLink";
import { PageHead } from "@/app/dashboard/_components/PageHead";
import { rotateCheckerAction } from "../actions";

export async function generateMetadata() {
  const t = await getTranslations("event");
  return { title: t("links.title"), robots: { index: false } };
}

/** Links of a created event: public offer page and the private door-check link (owner only). */
export default async function EventLinksPage({ params }: PageProps<"/dashboard/new/event/[offerId]">) {
  const org = await getOrganizer();
  if (!org) redirect("/dashboard");
  const { offerId } = await params;
  const ev = getOwnedEvent(org.id, offerId);
  if (!ev || !ev.checkerToken) notFound();
  const t = await getTranslations("event");
  const checkPath = `/check/${ev.id}#t=${ev.checkerToken}`;

  return (
    <main className="zp-center">
      <PageHead back={t("new.back")} eyebrow={<Status kind="paid">{t("links.created")}</Status>} title={ev.title} />

      <section aria-labelledby="zp-offer-link" className="zp-panel mt-8 !gap-3">
        <h2 id="zp-offer-link" className="text-title-md">{t("links.offer")}</h2>
        <p className="text-body text-text-muted">{t("links.offerHint")}</p>
        <CopyLink path={`/o/${ev.slug}`} primary labelledBy="zp-offer-link" />
        <ButtonLink href={`/o/${ev.slug}`} variant="text" className="self-start">{t("links.openOffer")}</ButtonLink>
      </section>

      <section aria-labelledby="zp-check-link" className="zp-panel mt-8 !gap-3">
        <h2 id="zp-check-link" className="text-title-md">{t("links.checker")}</h2>
        <p className="text-body text-text-muted">{t("links.checkerHint")}</p>
        <CopyLink path={checkPath} secret labelledBy="zp-check-link" />
        <Note tone="alert">{t("links.checkerWarning")}</Note>
        <a href={checkPath} target="_blank" rel="noopener noreferrer" className="zp-btn zp-btn--text self-start">
          {t("links.openChecker")}
        </a>
        <form action={rotateCheckerAction} className="mt-2 flex flex-col gap-1">
          <input type="hidden" name="offerId" value={ev.id} />
          <button type="submit" className="zp-btn zp-btn--text self-start">{t("links.rotate")}</button>
          <p className="text-body-sm text-text-muted">{t("links.rotateHint")}</p>
        </form>
      </section>
    </main>
  );
}
