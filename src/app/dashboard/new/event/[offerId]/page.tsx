import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getOrganizer } from "@/lib/session";
import { getOwnedEvent } from "@/app/check/_lib/events";
import { CopyLink } from "../CopyLink";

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
    <main className="max-w-2xl">
      <Link href="/dashboard" className="text-sm text-muted underline underline-offset-4">← {t("new.back")}</Link>
      <p className="mt-4 flex w-fit items-center gap-2 rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
        <svg aria-hidden width="14" height="14" viewBox="0 0 12 12"><path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {t("links.created")}
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance">{ev.title}</h1>

      <section className="mt-8 card p-5">
        <CopyLink path={`/o/${ev.slug}`} label={t("links.offer")} />
        <p className="mt-2 text-sm text-muted">{t("links.offerHint")}</p>
        <Link href={`/o/${ev.slug}`} className="mt-3 inline-block text-sm text-accent-strong underline underline-offset-4">{t("links.openOffer")}</Link>
      </section>

      <section className="mt-5 card border-red-200 p-5 dark:border-red-900/60">
        <CopyLink path={checkPath} label={t("links.checker")} secret />
        <div role="note" className="mt-3 flex gap-3 rounded-xl bg-red-50 p-3 text-sm text-red-900 dark:bg-red-950/50 dark:text-red-200">
          <svg aria-hidden width="18" height="18" viewBox="0 0 20 20" className="mt-0.5 shrink-0"><path d="M10 2l8.5 15h-17L10 2z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M10 8v4M10 14.5v.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          <p>{t("links.checkerWarning")}</p>
        </div>
        <p className="mt-3 text-sm text-muted">{t("links.checkerHint")}</p>
        <a href={checkPath} target="_blank" rel="noopener noreferrer" className="btn-secondary mt-4">{t("links.openChecker")}</a>
      </section>
    </main>
  );
}
