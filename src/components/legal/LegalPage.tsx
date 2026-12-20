// Privacy policy and terms of use (/privacy, /terms). The text lives in messages/<locale>/legal.json:
// each section is { id, title, body }, where a body item is a paragraph (string) or a bullet list (string[]).
// URLs inside the text become links. One readable column with a table of contents beside it on desktop.
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { LegalVignette } from "@/components/art/pages";

export type LegalDoc = "privacy" | "terms";

export interface LegalSection {
  id: string;
  title: string;
  body: (string | string[])[];
}

const URL_RE = /(https?:\/\/[^\s),;]+[^\s),;.])/g;

/** Splits text on URLs and returns React nodes with the URLs as links. */
export function linkify(text: string): ReactNode[] {
  return text.split(URL_RE).map((part, i) =>
    i % 2 === 1 ? (
      <a key={i} href={part} target="_blank" rel="noreferrer" className="underline underline-offset-2">
        {part.replace(/^https?:\/\//, "")}
      </a>
    ) : (
      part
    ),
  );
}

export async function LegalPage({ doc }: { doc: LegalDoc }) {
  const t = await getTranslations("legal");
  const sections = t.raw(`${doc}.sections`) as LegalSection[];
  const titleId = `${doc}-title`;

  return (
    <main className="zp-container pt-6 pb-16 lg:pt-12">
      <article className="zp-cols" aria-labelledby={titleId}>
        <header className="flex flex-col gap-8 lg:col-span-12 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4">
            <span className="zp-tag self-start">{t("badge")}</span>
            <h1 id={titleId} className="text-display-md lg:text-display-lg">
              {t(`${doc}.title`)}
            </h1>
            <p className="text-body-lg max-w-[40em] text-text-muted">{t(`${doc}.lead`)}</p>
            <p className="text-body-sm text-text-muted">{t("effective")}</p>
          </div>
          <LegalVignette className="shrink-0 max-lg:hidden" label={t("badge")} />
        </header>

        <nav aria-label={t("tocLabel")} className="lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
          <div className="zp-panel !gap-3 !p-6">
            <p className="text-label text-text-muted">{t("tocLabel")}</p>
            {/* touch screens: each row is a ~32 px tap target (the bare 18 px line was too small); mouse: as before */}
            <ol className="flex flex-col gap-2 text-body-sm max-lg:gap-0">
              {sections.map((s, i) => (
                <li key={s.id} className="flex items-baseline gap-2">
                  <span className="w-5 flex-none text-text-muted tabular-nums">{i + 1}.</span>
                  <a href={`#${s.id}`} className="flex-1 hover:underline underline-offset-2 max-lg:py-[7px]">
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className="flex flex-col gap-10 lg:col-span-8">
          <p className="zp-alert" role="note">
            {t("notice")}
          </p>
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="zp-prose scroll-mt-24">
              <h2 id={`${s.id}-h`}>
                <span className="text-text-muted tabular-nums">{i + 1}.</span> {s.title}
              </h2>
              {s.body.map((b, j) =>
                Array.isArray(b) ? (
                  <ul key={j}>
                    {b.map((item, k) => (
                      <li key={k}>{linkify(item)}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={j}>{linkify(b)}</p>
                ),
              )}
            </section>
          ))}
          <p className="zp-note">
            {doc === "privacy" ? t("seeAlsoTerms") : t("seeAlsoPrivacy")}{" "}
            <a href={doc === "privacy" ? "/terms" : "/privacy"} className="underline underline-offset-2">
              {doc === "privacy" ? t("footer.terms") : t("footer.privacy")}
            </a>
          </p>
        </div>
      </article>
    </main>
  );
}
