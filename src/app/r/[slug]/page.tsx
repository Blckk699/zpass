// /r/<slug>: read one paid item in place (#43). The public description is the teaser; under it, either the lock
// (pay right here, the page unlocks itself) or, with a live access session, the paid page, media, file or link.
// Works for every course offer: a course is exactly one item per payment, this is its article-style reader.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { ACCESS_COOKIE } from "@/lib/challenges";
import { getAccessInfo } from "@/app/course/_lib/content";
import { shortDayTime } from "@/app/course/_lib/dates";
import { Markdown } from "@/app/course/_components/Markdown";
import { Text } from "@/components/shell/Text";
import { formatKzt } from "@/components/shell/format";
import { ButtonLink, Note, PassNumber, Status, buttonClass } from "@/components/ui";
import { loadReaderItem, readerContent } from "../_lib/paywall";
import { Paywall } from "../_components/Paywall";

export const dynamic = "force-dynamic";

/** Next passes non-ASCII params percent-encoded. */
function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

export async function generateMetadata({ params }: PageProps<"/r/[slug]">): Promise<Metadata> {
  const item = loadReaderItem(decodeSlug((await params).slug));
  return { title: item?.title, referrer: "no-referrer" };
}

export default async function ReaderPage({ params }: PageProps<"/r/[slug]">) {
  const item = loadReaderItem(decodeSlug((await params).slug));
  if (!item) notFound();
  const t = await getTranslations("paywall");
  const locale = await getLocale();
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  const content = readerContent(item.id, token);
  const access = content ? getAccessInfo(item.id, token) : null;
  const price = formatKzt(item.priceKzt, locale);
  // Long teasers fade out into the lock; a short one is shown whole.
  const fade = !content && item.teaser.length > 600;

  return (
    <main className="zp-narrow flex flex-col gap-8 pt-6 pb-16 lg:pt-12">
      <header className="flex flex-col gap-3">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="zp-tag">{t("label")}</span>
          {content ? (
            access && <Status kind="verified">{t("openUntil", { date: shortDayTime(access.expiresAt, locale) })}</Status>
          ) : (
            <Status kind="awaiting">{t("lockedStatus", { price })}</Status>
          )}
        </p>
        <h1 className={item.title.length > 40 ? "text-title-lg lg:text-display-md text-balance" : "text-display-md lg:text-display-lg text-balance"}>
          {item.title}
        </h1>
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-text-muted">{item.orgName}</span>
          {item.verified && <Status kind="verified">{t("verified")}</Status>}
        </p>
      </header>

      {item.teaser && (
        <div className={fade ? "relative max-h-[22em] overflow-hidden" : undefined}>
          <Text>{item.teaser}</Text>
          {fade && (
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-bg" />
          )}
        </div>
      )}

      {!content ? (
        <section aria-label={t("lockLabel")} className="zp-panel flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-title-md">{t("lockTitle")}</h2>
            <p className="text-text-muted">{t("lockBody", { price })}</p>
          </div>
          <Paywall offerId={item.id} offerTitle={item.title} price={price} />
        </section>
      ) : (
        <>
          <hr className="border-0 border-t border-line" />
          {content.kind === "page" ? (
            <article>
              <Markdown source={content.markdown} />
            </article>
          ) : content.kind === "file" ? (
            <section className="flex flex-col gap-3">
              {content.media === "video" ? (
                <video controls playsInline preload="metadata" className="w-full rounded-lg bg-black" src={`/api/paywall/${item.id}/media`} />
              ) : content.media === "audio" ? (
                <audio controls preload="metadata" className="w-full" src={`/api/paywall/${item.id}/media`} />
              ) : content.media === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element -- private file behind the access cookie, not optimizable
                <img src={`/api/paywall/${item.id}/media`} alt={item.title} className="w-full rounded-lg" />
              ) : null}
              <p className="text-body-strong break-all">{content.fileName}</p>
              {/* The course download: same gate, served as an attachment. */}
              <a href={`/api/offers/${item.id}/content`} className={buttonClass({ variant: content.media ? "text" : "primary", className: "self-start" })} download>
                {t("download")}
              </a>
            </section>
          ) : content.kind === "link" ? (
            <section className="flex flex-col gap-3">
              <p className="t-code break-all text-text-muted">{content.url}</p>
              <a href={content.url} target="_blank" rel="noopener noreferrer nofollow" className={buttonClass({ className: "self-start" })}>
                {t("openLink")}
              </a>
              <Note>{t("linkNote")}</Note>
            </section>
          ) : (
            <p className="text-text-muted">{t("empty")}</p>
          )}
          <div className="flex flex-col gap-3">
            {access && <PassNumber value={access.fingerprint} own ownLabel={t("yourPass")} />}
            <Note>{t("sessionNote")}</Note>
            <ButtonLink href="/my" variant="text" className="self-start">{t("toPasses")}</ButtonLink>
          </div>
        </>
      )}
    </main>
  );
}
