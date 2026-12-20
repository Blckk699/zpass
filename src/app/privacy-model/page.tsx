// Privacy model (/privacy-model): who sees what in a ZPass purchase, in detail. The landing has the short table;
// this page goes party by party (sees / does not see / why), walks one purchase step by step, and lists the limits
// honestly. Text: messages/<locale>/privacyModel.json. Every claim is grounded in src/lib and the legal pages.
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { EyeChip } from "@/components/art/landing";
import { FlowRail, HeaderArt, Ico, PartyIcon } from "@/components/privacy-model/art";
import { GITHUB_URL, INTRO, LIMITS, PARTIES, STEPS, type PartyText, type Step, type StepText } from "@/components/privacy-model/model";
import { Icon } from "@/components/ui/Icon";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("privacyModel");
  return { title: t("metaTitle"), description: t("metaDescription") };
}

const INTRO_ICON = { key: "key", watch: "eye", direct: "lock" } as const;
const INTRO_TONE = { key: "is-gold", watch: "is-ink", direct: "is-green" } as const;
const LINKS = [
  { key: "privacy", href: "/privacy", icon: "doc" },
  { key: "terms", href: "/terms", icon: "scale" },
  { key: "github", href: GITHUB_URL, icon: "code" },
] as const;

export default async function PrivacyModelPage() {
  const t = await getTranslations("privacyModel");
  const parties = t.raw("parties") as Record<string, PartyText>;
  const flow = t.raw("flow") as Record<Step, StepText>;
  const chips = Object.fromEntries(STEPS.map((s) => [s, flow[s].chip])) as Record<Step, string>;

  return (
    <main className="zp-container flex flex-col gap-14 pt-6 pb-16 lg:gap-20 lg:pt-12">
      <header className="zp-cols !items-center">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <span className="zp-tag">{t("badge")}</span>
          <h1 className="text-display-md lg:text-display-xl">{t("title")}</h1>
          <p className="text-body-lg max-w-[34em] text-text-muted">{t("lead")}</p>
        </div>
        <div className="flex justify-center lg:col-span-5 lg:justify-end">
          <HeaderArt labels={t.raw("art") as Parameters<typeof HeaderArt>[0]["labels"]} />
        </div>
        <ul className="grid gap-4 md:grid-cols-3 lg:col-span-12">
          {INTRO.map((k) => (
            <li key={k} className="zp-pm-intro">
              <span className={`zp-pm-tile is-lg ${INTRO_TONE[k]}`} aria-hidden><Ico name={INTRO_ICON[k]} /></span>
              <span className="flex flex-col gap-1">
                <b className="text-title-md">{t(`intro.${k}.title`)}</b>
                <span className="text-text-muted">{t(`intro.${k}.body`)}</span>
              </span>
            </li>
          ))}
        </ul>
      </header>

      <section aria-labelledby="parties" className="zp-pm-parties">
        <div className="zp-pm-parties__head">
          <h2 id="parties" className="text-display-md scroll-mt-6">{t("partiesTitle")}</h2>
          <p className="text-body-lg text-text-muted">{t("partiesLead")}</p>
          <p className="zp-pm-legend" aria-hidden>
            <span><EyeChip />{t("sees")}</span>
            <span><EyeChip off />{t("notSees")}</span>
          </p>
        </div>
        {PARTIES.map((p) => {
          const c = parties[p];
          return (
            <article key={p} className="zp-pm-party" aria-labelledby={`party-${p}`}>
              <div className="flex items-center gap-3">
                <PartyIcon kind={p} />
                <div className="flex min-w-0 flex-col">
                  <h3 id={`party-${p}`} className="text-title-lg">{c.role}</h3>
                  <span className="text-body-sm text-text-muted">{c.tag}</span>
                </div>
              </div>
              <div className="zp-pm-lists">
                <div>
                  <h4 className="zp-pm-label">{t("sees")}</h4>
                  <ul>
                    {c.sees.map((s) => <li key={s}><EyeChip /><span>{s}</span></li>)}
                  </ul>
                </div>
                <div>
                  <h4 className="zp-pm-label">{t("notSees")}</h4>
                  <ul className="is-off">
                    {c.notSees.map((s) => <li key={s}><EyeChip off /><span>{s}</span></li>)}
                  </ul>
                </div>
              </div>
              <p className="zp-pm-why"><b>{t("why")}.</b> {c.why}</p>
            </article>
          );
        })}
      </section>

      <section aria-labelledby="flow" className="zp-block zp-block--ink gap-8 lg:gap-10">
        <div className="flex flex-col gap-3">
          <h2 id="flow" className="text-display-md scroll-mt-6">{t("flowTitle")}</h2>
          <p className="text-body-lg zp-measure text-text-muted">{t("flowLead")}</p>
        </div>
        <FlowRail chips={chips} />
        <ol className="zp-pm-steps">
          {STEPS.map((s, i) => (
            <li key={s} className="zp-pm-step">
              <span className="zp-pm-step__n" aria-hidden>{i + 1}</span>
              <h3 className="text-title-md">{flow[s].title}</h3>
              <p className="text-text-muted">{flow[s].body}</p>
              <p className="zp-pm-label">{t("learns")}</p>
              <ul className="zp-pm-learns">
                {flow[s].learns.map((l) => (
                  <li key={l.who}><b>{l.who}</b><span>{l.what}</span></li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="limits" className="zp-block zp-block--accent gap-8 lg:gap-10">
        <div className="flex flex-col gap-3">
          <h2 id="limits" className="text-display-md scroll-mt-6">{t("limitsTitle")}</h2>
          <p className="text-body-lg zp-measure text-text-muted">{t("limitsLead")}</p>
        </div>
        <ul className="zp-pm-limits">
          {LIMITS.map((k) => (
            <li key={k}>
              <span className="zp-pm-tile is-ink" aria-hidden><Ico name="bang" /></span>
              <span className="flex flex-col gap-1">
                <b className="text-title-md">{t(`limits.${k}.title`)}</b>
                <span className="text-text-muted">{t(`limits.${k}.body`)}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="more" className="flex flex-col gap-6">
        <h2 id="more" className="text-display-md scroll-mt-6">{t("linksTitle")}</h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {LINKS.map(({ key, href, icon }) => {
            const external = href.startsWith("https:");
            const inner = (
              <>
                <span className="zp-pm-tile is-lg is-light" aria-hidden><Ico name={icon} /></span>
                <Icon name={external ? "external" : "arrow"} className="zp-pm-link__go" />
                <span className="flex flex-col gap-1 pr-6">
                  <b className="text-title-md">{t(`links.${key}.title`)}</b>
                  <span className="text-text-muted">{t(`links.${key}.body`)}</span>
                </span>
              </>
            );
            return (
              <li key={key}>
                {external ? (
                  <a href={href} target="_blank" rel="noreferrer" className="zp-pm-link">{inner}</a>
                ) : (
                  <Link href={href} className="zp-pm-link">{inner}</Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
