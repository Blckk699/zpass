import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { getDb, schema } from "@/db";
import { Text } from "@/components/shell/Text";
import { formatKzt } from "@/components/shell/format";
import { EventSlot } from "@/components/slots/EventSlot";
import { CourseSlot } from "@/components/slots/CourseSlot";
import { FundraiserSlot } from "@/components/slots/FundraiserSlot";
import { SpendingSlot } from "@/components/slots/SpendingSlot";
import type { OfferPublic } from "@/components/slots/types";

/** Next passes dynamic params percent-encoded for non-ASCII; decode defensively (old slugs may contain Cyrillic). */
function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

async function loadOffer(rawSlug: string) {
  const slug = decodeSlug(rawSlug);
  const row = getDb()
    .select({
      id: schema.offers.id, slug: schema.offers.slug, type: schema.offers.type, title: schema.offers.title,
      descriptionMd: schema.offers.descriptionMd, priceKzt: schema.offers.priceKzt, goalKzt: schema.offers.goalKzt,
      capacity: schema.offers.capacity, startsAt: schema.offers.startsAt, minConf: schema.offers.minConf,
      organizerId: schema.offers.organizerId,
      orgName: schema.organizers.profileName, orgUrl: schema.organizers.profileUrl, verified: schema.organizers.addressVerified,
    })
    .from(schema.offers)
    .innerJoin(schema.organizers, eq(schema.organizers.id, schema.offers.organizerId))
    .where(eq(schema.offers.slug, slug))
    .get();
  if (!row) return null;
  const { orgName, orgUrl, verified, ...offer } = row;
  return { offer: offer as OfferPublic, orgName, orgUrl, verified };
}

export async function generateMetadata({ params }: PageProps<"/o/[slug]">) {
  const { slug } = await params;
  const data = await loadOffer(slug);
  return { title: data?.offer.title ?? "ZPass" };
}

export default async function OfferPage({ params }: PageProps<"/o/[slug]">) {
  const { slug } = await params;
  const data = await loadOffer(slug);
  if (!data) notFound();
  const { offer, orgName, verified } = data;
  const t = await getTranslations("offer");
  const locale = await getLocale();

  const typeLabel = t(`type.${offer.type}`);
  const startsAt = offer.startsAt
    ? new Intl.DateTimeFormat(locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB", { dateStyle: "long", timeStyle: "short" }).format(new Date(offer.startsAt))
    : null;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <p className="text-sm font-medium text-accent-strong">{typeLabel}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl text-balance">{offer.title}</h1>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
        <span>{t("by", { name: orgName })}</span>
        {verified && (
          <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs font-medium text-foreground">
            <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" className="text-accent-strong"><path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {t("verified")}
          </span>
        )}
      </p>

      {(startsAt || offer.priceKzt != null || offer.goalKzt != null) && (
        <dl className="mt-6 grid grid-cols-2 gap-3">
          {offer.priceKzt != null && (
            <div className="card p-4"><dt className="text-xs text-muted">{t("price")}</dt><dd className="mt-1 text-xl font-semibold">{formatKzt(offer.priceKzt, locale)}</dd></div>
          )}
          {offer.goalKzt != null && (
            <div className="card p-4"><dt className="text-xs text-muted">{t("goal")}</dt><dd className="mt-1 text-xl font-semibold">{formatKzt(offer.goalKzt, locale)}</dd></div>
          )}
          {startsAt && (
            <div className="card p-4"><dt className="text-xs text-muted">{t("when")}</dt><dd className="mt-1 text-sm font-medium">{startsAt}</dd></div>
          )}
        </dl>
      )}

      {offer.descriptionMd && <div className="mt-6"><Text>{offer.descriptionMd}</Text></div>}

      <section className="mt-8 card p-5" aria-label={t("actionLabel")}>
        {offer.type === "event" && <EventSlot offer={offer} />}
        {offer.type === "course" && <CourseSlot offer={offer} />}
        {offer.type === "fundraiser" && <FundraiserSlot offer={offer} />}
        <p className="mt-4 text-xs text-muted">{t("privacyNote")}</p>
      </section>

      {offer.type === "fundraiser" && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">{t("spendingTitle")}</h2>
          <div className="mt-3"><SpendingSlot offer={offer} /></div>
        </section>
      )}
    </main>
  );
}
