// Landing (README Screens: Main, Landing-Desktop). A headline, one button, the pass block; then sections as
// title-left (cols 1–4) / content-right (cols 5–12) rows. No cards, no icons, no pills.
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/Button";
import { PassNumber } from "@/components/ui/PassNumber";
import { Kind, Status } from "@/components/ui/Status";

const DEMOS = [
  { slug: "demo-meetup", key: "meetup" },
  { slug: "demo-course", key: "course" },
  { slug: "demo-fundraiser", key: "fundraiser" },
] as const;
const STEPS = ["pay", "pass", "prove"] as const;
const WHO = ["buyer", "organizer", "service", "checker", "public", "chain"] as const;

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="zp-cols">
      <h2 id={id} className="text-title-md lg:col-span-4 lg:text-title-lg scroll-mt-6">{title}</h2>
      <div className="min-w-0 lg:col-span-8 lg:col-start-5">{children}</div>
    </section>
  );
}

export default async function Home() {
  const t = await getTranslations("shell");
  return (
    <main className="zp-container flex flex-col gap-16 pt-8 pb-12 lg:gap-24 lg:pt-16">
      <section className="zp-cols items-end">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <h1 className="text-display-md md:text-display-lg lg:text-display-xl">{t("heroTitle")}</h1>
          <p className="t-body-lg zp-measure text-text-muted">{t("heroBody")}</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
            <ButtonLink href="/o/demo-meetup" variant="primary" size="lg">{t("tryDemo")}</ButtonLink>
            <ButtonLink href="/dashboard" variant="text" className="self-start sm:self-auto">{t("sell")}</ButtonLink>
          </div>
        </div>
        <div className="lg:col-span-4 lg:col-start-9">
          <article className="zp-pass" aria-label={t("sample.yours")}>
            <div className="zp-pass__body">
              <Kind>{t("sample.type")}</Kind>
              <p className="zp-pass__title">{t("sample.title")}</p>
              <p className="zp-pass__sub">{t("sample.meta")}</p>
            </div>
            <div className="zp-pass__no">
              <PassNumber value="37661418 5395cd8c" size="lg" own ownLabel={t("sample.yours")} />
              <Status kind="paid">{t("sample.paid")}</Status>
            </div>
          </article>
        </div>
      </section>

      <Section id="how" title={t("howTitle")}>
        <ol className="grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-col gap-1">
              <span className="t-code text-text-muted">{i + 1}</span>
              <h3 className="t-title-sm">{t(`steps.${s}.title`)}</h3>
              <p className="text-text-muted">{t(`steps.${s}.body`)}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="sell" title={t("sellTitle")}>
        <ul className="zp-list zp-list--flush">
          {DEMOS.map((d) => (
            <li key={d.slug} className="flex-col !items-start !gap-1 md:flex-row md:!items-baseline md:!gap-6">
              <h3 className="t-title-sm md:w-1/4 md:shrink-0">{t(`demos.${d.key}.title`)}</h3>
              <p className="flex-1 text-text-muted">{t(`demos.${d.key}.body`)}</p>
              <Link href={`/o/${d.slug}`} className="inline-flex min-h-11 items-center font-medium underline decoration-1 underline-offset-[3px] md:min-h-0">
                {t("demoLink")}
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="who" title={t("whoTitle")}>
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
      </Section>

      <Section id="limits" title={t("limitsTitle")}>
        <p className="t-body-lg zp-measure">{t("limitsBody")}</p>
      </Section>
    </main>
  );
}
