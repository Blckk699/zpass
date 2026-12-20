// Landing (design v3). A gold hero with the tilted pass, a trust strip, three steps, the three offer types as
// coloured blocks plus a row of four more uses, who-sees-what with trust points, the limits, and one call each for
// buyers and organizers.
import { getTranslations } from "next-intl/server";
import { CoinStack, Padlock, Shield, Ticket3D, TicketStack } from "@/components/art";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

const STEPS = ["pay", "pass", "prove"] as const;
const POINTS = ["shielded", "browser", "direct"] as const;
const TRUST = ["key", "watch", "open"] as const;
const WHO = ["buyer", "organizer", "service", "checker", "public", "chain"] as const;
const GITHUB = "https://github.com/Blckk699/zpass";
const MORE = [
  { key: "stream", href: "/s/demo-stream" },
  { key: "membership", href: "/o/demo-club" },
  { key: "gift", href: "/o/demo-meetup" },
  { key: "telegram", href: "https://t.me/zpasskz_bot" },
] as const;

function Tick() {
  return (
    <span className="zp-tick" aria-hidden>
      <Icon name="check" />
    </span>
  );
}

export default async function Home() {
  const t = await getTranslations("shell");
  return (
    <main className="flex flex-col gap-20 pb-4 lg:gap-28">
      <div className="mx-auto w-full max-w-[1440px] px-2 md:px-4">
        <section className="zp-block zp-block--accent zp-hero" aria-labelledby="hero-h">
          <div className="zp-hero__in">
            <div className="flex flex-col gap-5">
              <h1 id="hero-h">{t("heroTitle")}</h1>
              <p className="zp-hero__lead">{t("heroBody")}</p>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
                <ButtonLink href="/o/demo-meetup" variant="primary" size="lg">{t("tryDemo")}</ButtonLink>
                <ButtonLink href="/dashboard" size="lg">{t("sell")}</ButtonLink>
              </div>
              <ul className="zp-pills mt-3">
                {POINTS.map((p) => (
                  <li key={p}><Tick />{t(`heroPoints.${p}`)}</li>
                ))}
              </ul>
            </div>
            <Ticket3D
              label={t("passArt", { title: t("sample.title") })}
              kind={t("sample.type")}
              title={t("sample.title")}
              meta={t("sample.meta")}
              yours={t("sample.yours")}
              paid={t("sample.paid")}
              number={["3766", "1418", "5395", "cd8c"]}
            />
          </div>
        </section>
        <ul className="zp-trust zp-container" aria-label={t("trustStripLabel")}>
          <li>
            <Tick />
            <a href={GITHUB} target="_blank" rel="noreferrer">{t("trustStrip.open")}</a>
          </li>
          <li><Tick />{t("trustStrip.testnet")}</li>
          <li><Tick />{t("trustStrip.viewing")}</li>
        </ul>
      </div>

      <section className="zp-container flex flex-col gap-10" aria-labelledby="how">
        <h2 id="how" className="text-display-md lg:text-display-lg scroll-mt-6">{t("howTitle")}</h2>
        <ol className="zp-flow">
          {STEPS.map((s, i) => (
            <li key={s}>
              <span className="zp-flow__n" aria-hidden>{i + 1}</span>
              <h3>{t(`steps.${s}.title`)}</h3>
              <p className="text-body-lg text-text-muted">{t(`steps.${s}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="zp-container flex flex-col gap-8" aria-labelledby="sell">
        <div className="flex flex-col gap-3">
          <h2 id="sell" className="text-display-md lg:text-display-lg scroll-mt-6">{t("sellTitle")}</h2>
          <p className="text-body-lg text-text-muted">{t("sellLead")}</p>
        </div>
        <div className="zp-bento">
          <article className="zp-block zp-block--ink zp-case lg:col-span-7">
            <div className="zp-case__text">
              <h3>{t("demos.meetup.title")}</h3>
              <p>{t("demos.meetup.body")}</p>
            </div>
            <ButtonLink href="/o/demo-meetup" variant="primary" className="zp-case__cta">{t("demos.meetup.cta")}</ButtonLink>
            <TicketStack className="zp-case__art" />
          </article>
          <article className="zp-block zp-block--accent zp-case lg:col-span-5">
            <div className="zp-case__text">
              <h3>{t("demos.course.title")}</h3>
              <p>{t("demos.course.body")}</p>
            </div>
            <ButtonLink href="/o/demo-course" variant="primary" className="zp-case__cta">{t("demos.course.cta")}</ButtonLink>
            <Padlock className="zp-case__art !w-[150px] lg:!w-[180px]" />
          </article>
          <article className="zp-block zp-block--green zp-case zp-case--wide lg:col-span-12">
            <div className="zp-case__text">
              <h3>{t("demos.fundraiser.title")}</h3>
              <p>{t("demos.fundraiser.body")}</p>
            </div>
            <ButtonLink href="/o/demo-fundraiser" variant="primary" className="zp-case__cta">{t("demos.fundraiser.cta")}</ButtonLink>
            <CoinStack className="zp-case__art" />
          </article>
        </div>
        <div className="mt-4 flex flex-col gap-4 lg:mt-6 lg:gap-6">
          <h3 className="text-title-lg">{t("moreTitle")}</h3>
          <ul className="zp-more">
            {MORE.map(({ key, href }) => (
              <li key={key} className="zp-block zp-more__card">
                <h4>{t(`more.${key}.title`)}</h4>
                <p>{t(`more.${key}.body`)}</p>
                <ButtonLink href={href} external={href.startsWith("https:")} size="sm" className="mt-auto self-start">
                  {t(`more.${key}.cta`)}
                  <Icon name={href.startsWith("https:") ? "external" : "arrow"} />
                </ButtonLink>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="zp-container" aria-labelledby="who">
        <div className="zp-block gap-10">
          <div className="zp-cols !gap-y-6">
            <div className="flex flex-col gap-3 lg:col-span-8">
              <h2 id="who" className="text-display-md lg:text-display-lg scroll-mt-6">{t("whoTitle")}</h2>
              <p className="text-body-lg zp-measure text-text-muted">{t("whoLead")}</p>
            </div>
            <Shield className="hidden !w-[120px] justify-self-end lg:col-span-3 lg:col-start-10 lg:block" />
          </div>
          <table className="zp-who">
            <thead>
              <tr>
                <th scope="col">{t("who.role")}</th>
                <th scope="col">{t("who.sees")}</th>
                <th scope="col">{t("who.notSees")}</th>
              </tr>
            </thead>
            <tbody>
              {WHO.map((w) => (
                <tr key={w}>
                  <td>{t(`who.rows.${w}.role`)}</td>
                  <td data-k={t("who.sees")}>{t(`who.rows.${w}.sees`)}</td>
                  <td data-k={t("who.notSees")}>{t(`who.rows.${w}.notSees`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6 lg:mt-14">
          {TRUST.map((k) => (
            <li key={k} className="flex flex-col gap-2">
              <h3 className="text-title-md">{t(`trust.${k}.title`)}</h3>
              <p className="text-text-muted">{t(`trust.${k}.body`)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 lg:mt-14" id="limits">
          <h2 className="text-title-sm">{t("limitsTitle")}</h2>
          <p className="max-w-[44em] text-text-muted">{t("limitsBody")}</p>
        </div>
      </section>

      <section className="zp-container" aria-label={t("tryDemo")}>
        <div className="zp-split">
          <div className="zp-block zp-block--accent gap-6 lg:min-h-[280px]">
            <div className="flex flex-col gap-3">
              <h2 className="text-display-md lg:text-display-lg">{t("cta.buyerTitle")}</h2>
              <p className="text-body-lg max-w-[26em]">{t("cta.buyerBody")}</p>
            </div>
            <ButtonLink href="/o/demo-meetup" variant="primary" size="lg" className="mt-auto self-start max-sm:w-full">{t("tryDemo")}</ButtonLink>
          </div>
          <div className="zp-block zp-block--ink gap-6 lg:min-h-[280px]">
            <div className="flex flex-col gap-3">
              <h2 className="text-display-md lg:text-display-lg">{t("cta.orgTitle")}</h2>
              <p className="text-body-lg max-w-[26em] text-text-muted">{t("cta.orgBody")}</p>
            </div>
            <ButtonLink href="/dashboard" variant="primary" size="lg" className="mt-auto self-start max-sm:w-full">{t("cta.orgButton")}</ButtonLink>
          </div>
        </div>
      </section>
    </main>
  );
}
