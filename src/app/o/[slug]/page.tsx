// Offer page (v3: the buy column is a tonal panel, the type is a gold tag). v4: one layout for every type: header,
// facts and description on the left, the action panel on the right, then "how it works" with a third step written
// for the type and a type-coloured "what you get" block with art, so the lower half is never empty. A membership
// (an event with validityDays) gets its own tag, "valid N days" instead of a date, and no seat counter. Base anatomy from README "OfferHeader", Screens: Offer-Event, Offer-Event-Desktop, Fund). No cover: type word, title,
// organizer with a verified Status, facts as a two-column list, prose. Price + the slot's buy action sit in
// columns 9–12 on desktop and after the content on phones. Slots own their insides (#6 #7 #8 #9).
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { getDb, schema } from "@/db";
import { getKztPerZec } from "@/lib/rates";
import { Text } from "@/components/shell/Text";
import { formatKzt } from "@/components/shell/format";
import { Facts } from "@/components/ui/Table";
import { Note } from "@/components/ui/Note";
import { PriceBlock } from "@/components/ui/PriceBlock";
import { Status } from "@/components/ui/Status";
import { EventSlot } from "@/components/slots/EventSlot";
import { CourseSlot } from "@/components/slots/CourseSlot";
import { FundraiserSlot } from "@/components/slots/FundraiserSlot";
import { SpendingSlot } from "@/components/slots/SpendingSlot";
import { CoinStack, Padlock, TicketStack } from "@/components/art";
import type { OfferPublic } from "@/components/slots/types";

/** Next passes dynamic params percent-encoded for non-ASCII; decode defensively (old slugs may contain Cyrillic). */
function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

const STEPS = ["pay", "pass", "prove"] as const;
/** Block colour of the "what you get" block per kind of offer. */
const GET_TONE = { event: "zp-block--ink", membership: "zp-block--ink", course: "zp-block--accent", fundraiser: "zp-block--green" } as const;

async function loadOffer(rawSlug: string) {
  const slug = decodeSlug(rawSlug);
  const row = getDb()
    .select({
      id: schema.offers.id, slug: schema.offers.slug, type: schema.offers.type, title: schema.offers.title,
      descriptionMd: schema.offers.descriptionMd, priceKzt: schema.offers.priceKzt, goalKzt: schema.offers.goalKzt,
      capacity: schema.offers.capacity, startsAt: schema.offers.startsAt, minConf: schema.offers.minConf,
      venue: schema.offers.venue, validityDays: schema.offers.validityDays,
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

/** "Sunday, 20 December, 19:00" in Astana time (UTC+5), same shape in every language. */
function formatStart(ms: number, locale: string): string {
  const tag = locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB";
  const parts = new Intl.DateTimeFormat(tag, {
    weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Etc/GMT-5",
  }).formatToParts(new Date(ms));
  const p = (type: string) => parts.find((x) => x.type === type)?.value ?? "";
  const weekday = p("weekday");
  return `${weekday.charAt(0).toLocaleUpperCase(tag) + weekday.slice(1)}, ${p("day")} ${p("month")}, ${p("hour")}:${p("minute")}`;
}

async function rate(): Promise<number | null> {
  try {
    return await getKztPerZec();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps<"/o/[slug]">) {
  const { slug } = await params;
  const data = await loadOffer(slug);
  return data ? { title: data.offer.title } : {};
}

export default async function OfferPage({ params }: PageProps<"/o/[slug]">) {
  const { slug } = await params;
  const data = await loadOffer(slug);
  if (!data) notFound();
  const { offer, orgName, verified } = data;
  const t = await getTranslations("offer");
  const ts = await getTranslations("shell");
  const locale = await getLocale();
  const kztPerZec = offer.priceKzt != null || offer.type === "fundraiser" ? await rate() : null;

  const isFund = offer.type === "fundraiser";
  const days = offer.type === "event" && offer.validityDays ? offer.validityDays : null;
  const kind = days ? "membership" : offer.type;
  const facts = [
    days ? { key: "valid", label: t("valid"), value: t("validValue", { days }) } : null,
    !days && offer.startsAt ? { key: "when", label: t("when"), value: formatStart(offer.startsAt, locale) } : null,
    offer.venue ? { key: "where", label: t("where"), value: offer.venue } : null,
    offer.goalKzt != null ? { key: "goal", label: t("goal"), value: formatKzt(offer.goalKzt, locale) } : null,
  ].filter((f): f is NonNullable<typeof f> => f != null);

  const slot =
    offer.type === "event" ? <EventSlot offer={offer} /> :
    offer.type === "course" ? <CourseSlot offer={offer} /> :
    <FundraiserSlot offer={offer} />;

  const notes = (
    <div className="flex flex-col gap-2">
      <Note>{t("privacyNote")} {t("passNote")}</Note>
      {kztPerZec && <Note>{t("rateNote", { rate: formatKzt(Math.round(kztPerZec), locale) })}</Note>}
    </div>
  );

  return (
    <main className="zp-container pt-6 pb-12 lg:pt-12">
      <div className="zp-cols lg:grid-rows-[auto_1fr] lg:!gap-y-10">
        <div className="flex min-w-0 flex-col gap-8 lg:col-span-6">
          <header className="flex flex-col gap-3">
            <span className="zp-tag">{t(`type.${kind}`)}</span>
            <h1 className={offer.title.length > 40 ? "text-title-lg lg:text-display-lg" : "text-display-md lg:text-display-lg"}>
              {offer.title}
            </h1>
            <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-text-muted">{orgName}</span>
              {verified && <Status kind="verified">{t("verified")}</Status>}
            </p>
          </header>

          {facts.length > 0 && <Facts items={facts} />}

          {offer.descriptionMd && <Text>{offer.descriptionMd}</Text>}

        </div>

        {/* The action panel: right column on desktop, right after the description on phones. */}
        <aside aria-label={t("actionLabel")} className="zp-panel zp-panel--side lg:sticky lg:top-8 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-start">
          {offer.priceKzt != null && (
            <>
              <PriceBlock className="lg:hidden" kzt={formatKzt(offer.priceKzt, locale)} zec={kztPerZec ? (offer.priceKzt / kztPerZec).toFixed(4) : null} />
              <PriceBlock className="hidden lg:flex" size="lg" kzt={formatKzt(offer.priceKzt, locale)} zec={kztPerZec ? (offer.priceKzt / kztPerZec).toFixed(4) : null} />
            </>
          )}
          {slot}
          {notes}
        </aside>

        {/* Second row of the left column: after the action panel on phones, under the description on desktop. */}
        <div className="flex min-w-0 flex-col gap-10 lg:col-span-6 lg:col-start-1 lg:row-start-2">
          {isFund && (
            <section aria-labelledby="spending" className="zp-sec">
              <h2 id="spending">{t("spendingTitle")}</h2>
              <SpendingSlot offer={offer} />
            </section>
          )}
          <section aria-labelledby="offer-how" className="flex flex-col gap-6 border-t border-line pt-8">
            <h2 id="offer-how" className="text-title-lg">{ts("howTitle")}</h2>
            <ol className="zp-flow zp-flow--sm">
              {STEPS.map((s, i) => (
                <li key={s}>
                  <span className="zp-flow__n" aria-hidden>{i + 1}</span>
                  <h3>{s === "prove" ? t(`how3.${kind}.title`) : ts(`steps.${s}.title`)}</h3>
                  <p className="text-text-muted">{s === "prove" ? t(`how3.${kind}.body`) : ts(`steps.${s}.body`)}</p>
                </li>
              ))}
            </ol>
          </section>
          <section className={`zp-block ${GET_TONE[kind]} zp-case zp-get`} aria-labelledby="offer-get">
            <div className="zp-case__text">
              <p className="text-label text-text-muted">{t("get.kicker")}</p>
              <h2 id="offer-get">{t(`get.${kind}.title`, { days: days ?? 0 })}</h2>
              <p>{t(`get.${kind}.body`)}</p>
            </div>
            {kind === "course" ? <Padlock className="zp-case__art" /> : isFund ? <CoinStack className="zp-case__art" /> : <TicketStack className="zp-case__art" />}
          </section>
        </div>
      </div>
    </main>
  );
}
