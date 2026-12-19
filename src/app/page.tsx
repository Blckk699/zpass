import Link from "next/link";
import { getTranslations } from "next-intl/server";

const DEMOS = [
  { slug: "demo-meetup", key: "meetup" },
  { slug: "demo-course", key: "course" },
  { slug: "demo-fundraiser", key: "fundraiser" },
] as const;

export default async function Home() {
  const t = await getTranslations("shell");
  const steps = ["pay", "pass", "prove"] as const;
  return (
    <main className="mx-auto max-w-5xl px-4">
      <section className="py-14 sm:py-20 max-w-2xl">
        <p className="text-sm font-medium text-accent-strong">{t("kicker")}</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl text-balance">{t("heroTitle")}</h1>
        <p className="mt-4 text-lg text-muted text-pretty">{t("heroBody")}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/o/demo-meetup" className="btn-primary">{t("tryDemo")}</Link>
          <Link href="/dashboard" className="btn-secondary">{t("forOrganizers")}</Link>
        </div>
      </section>

      <section aria-labelledby="how" className="py-6">
        <h2 id="how" className="text-sm font-semibold uppercase tracking-wide text-muted">{t("howTitle")}</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s} className="card p-5">
              <span className="flex size-7 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-ink">{i + 1}</span>
              <h3 className="mt-3 font-semibold">{t(`steps.${s}.title`)}</h3>
              <p className="mt-1 text-sm text-muted">{t(`steps.${s}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="demos" className="py-10">
        <h2 id="demos" className="text-sm font-semibold uppercase tracking-wide text-muted">{t("demosTitle")}</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-3">
          {DEMOS.map((d) => (
            <li key={d.slug}>
              <Link href={`/o/${d.slug}`} className="card block h-full p-5 transition-colors hover:border-accent-strong">
                <p className="text-xs font-medium text-accent-strong">{t(`demos.${d.key}.type`)}</p>
                <h3 className="mt-1 font-semibold">{t(`demos.${d.key}.title`)}</h3>
                <p className="mt-1 text-sm text-muted">{t(`demos.${d.key}.body`)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
