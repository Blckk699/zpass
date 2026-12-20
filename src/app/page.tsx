// Landing (design v3). A gold hero with the tilted pass, a trust strip, three steps, who it's for, the three offer
// types as coloured blocks plus a row of four more uses, the usual way vs ZPass, who-sees-what with trust
// points, the mobile app (APK download, App Store soon), a short FAQ, and one call each for buyers and organizers.
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CourseArt, EyeChip, FundArt, MoreArt, TicketsArt, WhoIcon } from "@/components/art/landing";
import { Hero } from "@/components/hero/Hero";
import { ButtonLink, buttonClass } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

const STEPS = ["pay", "pass", "prove"] as const;
const BULLETS = ["wallet", "private", "fee", "nodb"] as const;
const POINTS = ["shielded", "noAccount", "direct"] as const;
const TRUST = ["key", "watch", "open"] as const;
const WHO = ["buyer", "organizer", "service", "checker", "public", "chain"] as const;
const FOR = ["events", "streamers", "authors", "communities"] as const;
const VS = ["need", "knows", "money", "fee", "data"] as const;
const FAQ = ["legal", "lost", "anon", "telegram", "testnet"] as const;
const GITHUB = "https://github.com/Blckk699/zpass";
// The Android build lives on a GitHub Release, not in the repo. Bump both together when the APK changes.
const APK_URL = "https://github.com/Blckk699/zpass/releases/download/apps-v1.0/zpass-android.apk";
const APK_MB = "20";
const APP_POINTS = ["vault", "scan", "import"] as const;
const MORE = [
  { key: "stream", href: "/s/demo-stream" },
  { key: "membership", href: "/o/demo-club" },
  { key: "gift", href: "/o/demo-meetup" },
  { key: "telegram", href: "https://t.me/zpasskz_bot" },
] as const;

// ZEC currency sign (Z with a bar above and below), a key, and a signed check for the three steps.
const STEP_ICONS: Record<(typeof STEPS)[number], React.ReactNode> = {
  pay: (
    <svg viewBox="0 0 24 24">
      <path d="M12 2.5v3M12 18.5v3M7.5 6.5h9l-9 11h9" />
    </svg>
  ),
  pass: (
    <svg viewBox="0 0 24 24">
      <circle cx="8" cy="12" r="4" />
      <path d="M12 12h9M18 12v3M21 12v2" />
    </svg>
  ),
  prove: (
    <svg viewBox="0 0 24 24">
      <path d="M4 7V5a1 1 0 011-1h2M17 4h2a1 1 0 011 1v2M20 17v2a1 1 0 01-1 1h-2M7 20H5a1 1 0 01-1-1v-2" />
      <path d="M8 12.5l2.8 2.8L16.5 9" />
    </svg>
  ),
};

const FOR_ICONS: Record<(typeof FOR)[number], React.ReactNode> = {
  events: (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 8a2 2 0 012-2h12a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2a2 2 0 000-4z" /><path d="M14 6v12" strokeDasharray="2 2" />
    </svg>
  ),
  streamers: (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="12" rx="2" /><path d="M8 21h8M12 17v4M10 9l4 2-4 2z" />
    </svg>
  ),
  authors: (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 5.5A1.5 1.5 0 015.5 4H11v16H5.5A1.5 1.5 0 014 18.5zM20 5.5A1.5 1.5 0 0018.5 4H13v16h5.5a1.5 1.5 0 001.5-1.5z" />
    </svg>
  ),
  communities: (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 4L3 11l6 2 2 6 3-4 4 3z" /><path d="M9 13l12-9" />
    </svg>
  ),
};

function Tick() {
  return (
    <span className="zp-tick" aria-hidden>
      <Icon name="check" />
    </span>
  );
}

export default async function Home() {
  const t = await getTranslations("shell");
  const h = await getTranslations("landingHero");
  const b = await getTranslations("landingBullets");
  const f = await getTranslations("landingFor");
  const a = await getTranslations("landingApp");
  return (
    <main className="flex flex-col gap-24 pb-4 lg:gap-36">
      <div className="mx-auto w-full max-w-[1440px] px-2 md:px-4">
        <section className="zp-block zp-block--accent zp-hero zp-ringsbg" aria-labelledby="hero-h">
          <Hero
            headline={{
              id: "hero-h",
              words: h.raw("words") as string[],
              before: h("before"),
              after: h("after"),
              tail: h("tail"),
              label: h("a11y"),
            }}
            top={
              <ul className="zp-pills mb-4 justify-center lg:mb-6 lg:justify-start">
                {POINTS.map((p) => (
                  <li key={p}><Tick />{h(`points.${p}`)}</li>
                ))}
              </ul>
            }
          >
            <p className="zp-hero__lead">{h("lead")}</p>
            <div className="mt-2 flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-center lg:justify-start">
              <ButtonLink href="/login" variant="primary" size="lg">{h("create")}</ButtonLink>
              <ButtonLink href="#how" size="lg">{h("how")}</ButtonLink>
              <Link href="/o/demo-meetup" className="px-2 py-2 text-[15px] font-semibold hover:opacity-70">{h("demo")} →</Link>
            </div>
            <ul className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px] font-medium lg:justify-start" aria-label={b("title")}>
              {BULLETS.map((k) => (
                <li key={k} className="inline-flex items-center gap-1.5">
                  <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                  {b(`items.${k}.title`)}
                </li>
              ))}
            </ul>
            <a href="#app" className="mt-1 inline-flex items-center gap-1.5 self-center text-[13px] font-semibold underline decoration-1 underline-offset-4 hover:opacity-70 lg:self-start">
              <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="6" y="2.5" width="12" height="19" rx="3" /><path d="M10.5 18.5h3" /></svg>
              {a("hero")}
            </a>
          </Hero>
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
              <span className="zp-flow__n" aria-hidden>{STEP_ICONS[s]}</span>
              <span className="zp-flow__k">{t("stepLabel")} {i + 1}</span>
              <h3>{t(`steps.${s}.title`)}</h3>
              <p className="text-body-lg text-text-muted">{t(`steps.${s}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="zp-container -my-4 lg:-my-10" aria-labelledby="for">
        <div className="zp-block zp-block--ink zp-ringsbg zp-ringsbg--top relative gap-10 overflow-hidden">
          <span className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(244,183,40,0.18),transparent)]" aria-hidden />
          <div className="relative flex flex-col gap-3">
            <h2 id="for" className="text-display-md lg:text-display-lg scroll-mt-6">{t("forTitle")}</h2>
            <p className="text-body-lg zp-measure text-text-muted">{t("forLead")}</p>
          </div>
          <ul className="relative grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {FOR.map((k) => (
              <li key={k} className="flex flex-col gap-3 rounded-[24px] bg-white/[0.06] p-6 ring-1 ring-white/10">
                <span className="grid size-11 place-items-center rounded-2xl bg-[#F4B728] text-[#17150F]" aria-hidden>{FOR_ICONS[k]}</span>
                <h3 className="text-title-md break-words">{t(`for.${k}.title`)}</h3>
                <p className="text-text-muted">{t(`for.${k}.body`)}</p>
                <span className="mt-auto inline-flex w-fit flex-wrap items-center gap-x-2 rounded-[14px] bg-white/[0.08] px-3 py-1.5 font-mono text-[12px]" aria-hidden>
                  <b className="font-semibold whitespace-nowrap text-[#F4B728]">{f(`${k}.a`)}</b>
                  <span className="whitespace-nowrap text-text-muted">{f(`${k}.b`)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="zp-container flex flex-col gap-8" aria-labelledby="sell">
        <div className="flex flex-col gap-3">
          <h2 id="sell" className="text-display-md lg:text-display-lg scroll-mt-6">{t("sellTitle")}</h2>
          <p className="text-body-lg text-text-muted">{t("sellLead")}</p>
        </div>
        <div className="zp-bento">
          <article className="zp-block zp-block--ink zp-case zp-tex lg:col-span-12 xl:col-span-7">
            <div className="zp-case__text">
              <h3>{t("demos.meetup.title")}</h3>
              <p>{t("demos.meetup.body")}</p>
            </div>
            <ButtonLink href="/o/demo-meetup" variant="primary" className="zp-case__cta">{t("demos.meetup.cta")}</ButtonLink>
            <TicketsArt />
          </article>
          <article className="zp-block zp-block--accent zp-case zp-tex lg:col-span-12 xl:col-span-5">
            <div className="zp-case__text">
              <h3>{t("demos.course.title")}</h3>
              <p>{t("demos.course.body")}</p>
            </div>
            <ButtonLink href="/o/demo-course" variant="primary" className="zp-case__cta">{t("demos.course.cta")}</ButtonLink>
            <CourseArt />
          </article>
          <article className="zp-block zp-block--green zp-case zp-case--wide zp-tex lg:col-span-12">
            <div className="zp-case__text">
              <h3>{t("demos.fundraiser.title")}</h3>
              <p>{t("demos.fundraiser.body")}</p>
            </div>
            <ButtonLink href="/o/demo-fundraiser" variant="primary" className="zp-case__cta">{t("demos.fundraiser.cta")}</ButtonLink>
            <FundArt />
          </article>
        </div>
        <div className="mt-4 flex flex-col gap-4 lg:mt-6 lg:gap-6">
          <h3 className="text-title-lg">{t("moreTitle")}</h3>
          <ul className="zp-more">
            {MORE.map(({ key, href }) => (
              <li key={key} className="zp-block zp-more__card" data-k={key}>
                <MoreArt kind={key} />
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

      <section className="zp-container -my-4 lg:-my-10" aria-labelledby="vs">
        <div className="zp-block zp-block--ink zp-ringsbg zp-ringsbg--left gap-10">
          <div className="flex flex-col gap-3">
            <h2 id="vs" className="text-display-md lg:text-display-lg scroll-mt-6">{t("vsTitle")}</h2>
            <p className="text-body-lg zp-measure text-text-muted">{t("vsLead")}</p>
          </div>
          <table className="zp-who">
            <thead>
              <tr>
                <th scope="col">{t("vs.what")}</th>
                <th scope="col">{t("vs.usual")}</th>
                <th scope="col">{t("vs.zpass")}</th>
              </tr>
            </thead>
            <tbody>
              {VS.map((k) => (
                <tr key={k}>
                  <td>{t(`vs.rows.${k}.label`)}</td>
                  <td data-k={t("vs.usual")} className="text-text-muted">{t(`vs.rows.${k}.usual`)}</td>
                  <td data-k={t("vs.zpass")} className="!text-text">
                    <span className="inline-flex items-start gap-2"><Tick />{t(`vs.rows.${k}.zpass`)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="zp-container" aria-labelledby="who">
        <div className="zp-block zp-whoblock zp-ringsbg zp-ringsbg--top gap-10">
          <div className="flex items-start gap-4">
            <span className="mt-1 grid size-12 shrink-0 place-items-center rounded-2xl bg-[#0E5B3C] text-[#F4B728] max-sm:hidden" aria-hidden>
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
                <path d="M9 12l2.2 2.2L15.5 10" />
              </svg>
            </span>
            <div className="flex flex-col gap-3">
              <h2 id="who" className="text-display-md lg:text-display-lg scroll-mt-6">{t("whoTitle")}</h2>
              <p className="text-body-lg zp-measure text-text-muted">{t("whoLead")}</p>
            </div>
          </div>
          <table className="zp-who">
            <thead>
              <tr>
                <th scope="col">{t("who.role")}</th>
                <th scope="col"><span className="zp-who__cell"><EyeChip />{t("who.sees")}</span></th>
                <th scope="col"><span className="zp-who__cell"><EyeChip off />{t("who.notSees")}</span></th>
              </tr>
            </thead>
            <tbody>
              {WHO.map((w) => (
                <tr key={w}>
                  <td><span className="zp-who__role"><WhoIcon kind={w} />{t(`who.rows.${w}.role`)}</span></td>
                  <td><span className="zp-who__cell"><EyeChip /><span data-k={t("who.sees")}>{t(`who.rows.${w}.sees`)}</span></span></td>
                  <td><span className="zp-who__cell"><EyeChip off /><span data-k={t("who.notSees")}>{t(`who.rows.${w}.notSees`)}</span></span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Link href="/privacy-model" className="inline-flex items-center gap-2 self-start font-semibold underline-offset-4 hover:underline">
            {(await getTranslations("privacyModel"))("landingMore")}
            <Icon name="arrow" />
          </Link>
        </div>
        <ul className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6 lg:mt-14">
          {TRUST.map((k) => (
            <li key={k} className="flex flex-col gap-2">
              <h3 className="text-title-md">{t(`trust.${k}.title`)}</h3>
              <p className="text-text-muted">{t(`trust.${k}.body`)}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="zp-container" aria-labelledby="app">
        <div className="zp-block zp-block--ink zp-ringsbg zp-ringsbg--left zp-app overflow-hidden">
          <div className="zp-app__text">
            <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.14em] text-[#F4B728]">{a("kicker")}</span>
            <h2 id="app" className="text-display-md lg:text-display-lg scroll-mt-6">{a("title")}</h2>
            <p className="text-body-lg zp-measure text-text-muted">{a("lead")}</p>
            <ul className="zp-ticks mt-2">
              {APP_POINTS.map((k) => (
                <li key={k}><Tick />{a(`points.${k}`)}</li>
              ))}
            </ul>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
              <div className="flex flex-col gap-2">
                <ButtonLink href={APK_URL} variant="primary" size="lg" className="max-sm:w-full">
                  <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="currentColor" aria-hidden><path d="M17.6 9.48l1.84-3.18a.38.38 0 00-.66-.38l-1.86 3.22a11.5 11.5 0 00-9.84 0L5.22 5.92a.38.38 0 00-.66.38L6.4 9.48A10.8 10.8 0 001 18h22a10.8 10.8 0 00-5.4-8.52zM7 15.25a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5zm10 0a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5z" /></svg>
                  {a("android")}
                </ButtonLink>
                <span className="text-[13px] text-text-muted max-sm:text-center">{a("androidNote", { size: APK_MB })}</span>
              </div>
              <button type="button" aria-disabled="true" aria-label={a("iosLabel")} className={`${buttonClass({ size: "lg" })} zp-app__soon max-sm:w-full`}>
                <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="currentColor" aria-hidden><path d="M16.37 12.6c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.48.83-.72 0-1.82-.81-3-.79-1.54.02-2.96.9-3.76 2.28-1.6 2.78-.41 6.9 1.15 9.16.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.39-.92-2.41-3.65zM14.1 5.86c.63-.77 1.06-1.83.94-2.89-.91.04-2.01.61-2.66 1.37-.58.67-1.09 1.75-.96 2.79 1.02.08 2.05-.52 2.68-1.27z" /></svg>
                {a("ios")}
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[12px] font-semibold uppercase tracking-wide">{a("iosSoon")}</span>
              </button>
            </div>
            <p className="text-[13px] text-text-muted zp-measure">{a("pwa")}</p>
          </div>
          <div className="zp-app__phone">
            <div className="zp-app__device">
              <Image src="/landing/app-home.webp" alt={a("shotAlt")} width={540} height={1200} sizes="(min-width: 64rem) 300px, 240px" className="block h-auto w-full" />
            </div>
          </div>
        </div>
      </section>

      <section className="zp-container -mt-4 flex flex-col gap-8 lg:-mt-10" aria-labelledby="faq">
        <h2 id="faq" className="text-display-md lg:text-display-lg scroll-mt-6">{t("faqTitle")}</h2>
        <div className="flex flex-col">
          {FAQ.map((k) => (
            <details key={k} className="group border-b border-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-title-md [&::-webkit-details-marker]:hidden">
                {t(`faq.${k}.q`)}
                <Icon name="chevron-down" className="shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <p className="zp-measure pb-6 text-body-lg text-text-muted">{t(`faq.${k}.a`)}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="zp-container -mt-6 -mb-6 lg:-mt-12 lg:-mb-8" aria-label={t("tryDemo")}>
        <div className="zp-split">
          <div className="zp-block zp-block--accent zp-ringsbg zp-ringsbg--top gap-6 lg:min-h-[280px]">
            <div className="flex flex-col gap-3">
              <h2 className="text-display-md lg:text-display-lg">{t("cta.buyerTitle")}</h2>
              <p className="text-body-lg max-w-[26em]">{t("cta.buyerBody")}</p>
            </div>
            <ButtonLink href="/o/demo-meetup" variant="primary" size="lg" className="mt-auto self-start max-sm:w-full">{t("cta.buyerButton")}</ButtonLink>
          </div>
          <div className="zp-block zp-block--ink zp-ringsbg zp-ringsbg--top gap-6 lg:min-h-[280px]">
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
