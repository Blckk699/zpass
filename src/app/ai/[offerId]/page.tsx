// /ai/<offerId> — ZPass AI (#38): buy a credit pack with shielded ZEC, then ask the AI tutor or translate,
// every request signed by the pass key in this browser. Shows the unit economics of the pack.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { eq, or } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { offerEconomics } from "@/lib/ai/engine";
import { overpayConfig } from "@/lib/ai/overpay";
import { getKztPerZec } from "@/lib/rates";
import { formatKzt, formatZec } from "@/components/shell/format";
import { Icon, Note, PriceBlock, Status } from "@/components/ui";
import { CoinStack, Shield } from "@/components/art";
import { AiConsole } from "../_components/AiConsole";

export const metadata: Metadata = { referrer: "no-referrer" };
export const dynamic = "force-dynamic";

function loadOffer(idOrSlug: string) {
  const o = getDb()
    .select()
    .from(schema.offers)
    .where(or(eq(schema.offers.id, idOrSlug), eq(schema.offers.slug, idOrSlug)))
    .get();
  return o && o.type === "ai" && o.aiCredits && o.priceKzt ? o : null;
}

function Tick() {
  return (
    <span className="zp-tick" aria-hidden>
      <Icon name="check" />
    </span>
  );
}

export default async function AiPage({ params }: PageProps<"/ai/[offerId]">) {
  const { offerId } = await params;
  const offer = loadOffer(offerId);
  if (!offer) notFound();
  const t = await getTranslations("ai");
  const locale = await getLocale();
  const configured = overpayConfig() !== null;
  const econ = offerEconomics(offer.id)!;
  const rate = await getKztPerZec().catch(() => null);
  const kzt = (n: number) => formatKzt(n, locale);
  const kztFine = (n: number) =>
    n >= 10 ? formatKzt(Math.round(n), locale) : `${n.toLocaleString(locale === "en" ? "en-US" : "ru-RU", { maximumFractionDigits: 2 })}\u202f₸`;
  const credits = offer.aiCredits!;

  return (
    <main className="zp-container flex flex-col gap-10 pt-6 pb-12 lg:pt-12">
      <div className="zp-cols lg:!gap-y-10">
        <div className="flex min-w-0 flex-col gap-8 lg:col-span-7">
          <header className="flex flex-col gap-3">
            <span className="zp-tag">{t("label")}</span>
            <h1 className="text-display-md text-balance lg:text-display-lg">{offer.title}</h1>
            <p className="text-body-lg text-text-muted">{t("lead")}</p>
            <p>{configured ? <Status kind="verified">{t("online")}</Status> : <Status kind="warning">{t("notConfigured")}</Status>}</p>
          </header>
          {!configured && <Note tone="alert">{t("notConfiguredBody")}</Note>}
          <div className="zp-panel">
            <AiConsole offerId={offer.id} offerTitle={offer.title} credits={credits} configured={configured} />
          </div>
        </div>

        <aside aria-label={t("packLabel")} className="flex flex-col gap-6 lg:sticky lg:top-8 lg:col-span-5 lg:col-start-8 lg:self-start">
          <section className="zp-block zp-block--accent gap-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-2">
                <h2 className="text-title-md">{t("pack", { n: credits })}</h2>
                <PriceBlock size="lg" kzt={kzt(offer.priceKzt!)} zec={rate ? formatZec(offer.priceKzt! / rate) : null} />
              </div>
              <CoinStack className="h-20 w-20 shrink-0" />
            </div>
            <ul className="zp-ticks">
              <li><Tick /><span>{t("why.noAccount")}</span></li>
              <li><Tick /><span>{t("why.signed")}</span></li>
              <li><Tick /><span>{t("why.private")}</span></li>
            </ul>
          </section>

          <section aria-labelledby="econ" className="zp-block zp-block--ink gap-5">
            <div className="flex items-start justify-between gap-4">
              <h2 id="econ" className="text-title-md">{t("econ.title")}</h2>
              <Shield className="h-12 w-12 shrink-0" tone="gold" />
            </div>
            <div className="zp-figs">
              <div className="zp-fig">
                <span className="zp-fig__k">{t("econ.price")}</span>
                <span className="zp-fig__v">{kztFine(econ.priceKztPerCredit)}</span>
                <span className="zp-fig__s">{t("econ.perRequest")}</span>
              </div>
              <div className="zp-fig">
                <span className="zp-fig__k">{t("econ.cost")}</span>
                <span className="zp-fig__v">{econ.costKztPerRequest == null ? "—" : kztFine(econ.costKztPerRequest)}</span>
                <span className="zp-fig__s">
                  {econ.avgCostCents == null ? t("econ.noData") : t("econ.cents", { c: econ.avgCostCents.toFixed(3) })}
                </span>
              </div>
              <div className="zp-fig">
                <span className="zp-fig__k">{t("econ.margin")}</span>
                <span className="zp-fig__v text-accent-text">{econ.marginPct == null ? "—" : `${Math.round(econ.marginPct)}%`}</span>
                <span className="zp-fig__s">
                  {econ.marginKztPerRequest == null ? t("econ.noData") : t("econ.perRequestKzt", { v: kztFine(econ.marginKztPerRequest) })}
                </span>
              </div>
            </div>
            <p className="text-body-sm text-text-muted">
              {t("econ.note", { n: econ.requests, usd: kzt(econ.usdKzt) })}
              {econ.packCostKzt != null && ` ${t("econ.pack", { cost: kztFine(econ.packCostKzt), price: kzt(econ.priceKzt) })}`}
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
