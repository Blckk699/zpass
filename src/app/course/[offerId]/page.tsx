// /course/<offerId>: the course content, only with a live access session (cookie set by /c after signing).
// README Course-Locked / Course-Page / Course-File / Course-Link: type + status word, title, one sentence, your pass
// number, one ink "Open the course" when locked; content by kind when open, with quiet file/link actions.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { ACCESS_COOKIE } from "@/lib/challenges";
import { buttonClass, ButtonLink } from "@/components/ui/Button";
import { Note } from "@/components/ui/Note";
import { PassNumber } from "@/components/ui/PassNumber";
import { Kind, Status } from "@/components/ui/Status";
import { getAccessInfo, getCourseContent, getCourseMeta } from "../_lib/content";
import { shortDayTime } from "../_lib/dates";
import { Markdown } from "../_components/Markdown";
import { OpenCourseButton } from "../_components/OpenCourseButton";
import { LocalPassNumber } from "../_components/LocalPassNumber";

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function CoursePage({ params }: PageProps<"/course/[offerId]">) {
  const { offerId } = await params;
  const meta = getCourseMeta(offerId);
  if (!meta) notFound();
  const t = await getTranslations("course");
  const locale = await getLocale();
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  const content = getCourseContent(offerId, token);
  const access = content ? getAccessInfo(offerId, token) : null;

  return (
    <main className="zp-narrow flex flex-col gap-8 pt-6 pb-12 lg:pt-12">
      <header className="flex flex-col gap-2">
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <Kind>{t("label")}</Kind>
          {content ? (
            access && <Status kind="verified">{t("openUntil", { date: shortDayTime(access.expiresAt, locale) })}</Status>
          ) : (
            <Status kind="awaiting">{t("locked.status")}</Status>
          )}
        </p>
        <h1 className={meta.title.length > 40 ? "text-title-lg text-balance" : "text-display-md text-balance"}>{meta.title}</h1>
      </header>

      {!content ? (
        <>
          <p className="text-body-lg text-text-muted">{t("locked.body")}</p>
          <LocalPassNumber offerId={meta.id} />
          <div className="flex flex-col gap-6">
            <OpenCourseButton offerId={meta.id} primary short />
            <p className="flex flex-wrap items-baseline gap-x-2 text-body-sm text-text-muted">
              {t("locked.noPass")}
              <ButtonLink href={`/o/${meta.slug}`} variant="text">{t("locked.toOffer")}</ButtonLink>
            </p>
          </div>
        </>
      ) : (
        <>
          {access && <PassNumber value={access.fingerprint} size="lg" own ownLabel={t("yourPass")} />}
          {content.kind === "page" ? (
            <article>
              <Markdown source={content.markdown} />
            </article>
          ) : content.kind === "file" ? (
            <section className="flex flex-col gap-3">
              <p className="text-body-strong break-all">{content.fileName}</p>
              {/* Plain link: the browser downloads it with the httpOnly cookie. */}
              <a href={`/api/offers/${meta.id}/content`} className={buttonClass({ className: "self-start" })} download>
                {t("file.download")}
              </a>
              <Note>{t("file.note")}</Note>
            </section>
          ) : content.kind === "link" ? (
            <section className="flex flex-col gap-3">
              <h2 className="text-title-sm">{t("link.title")}</h2>
              <p className="t-code break-all text-text-muted">{content.url}</p>
              <a href={content.url} target="_blank" rel="noopener noreferrer nofollow" className={buttonClass({ className: "self-start" })}>
                {t("link.open")}
              </a>
              <Note>{t("link.note")}</Note>
            </section>
          ) : (
            <p className="text-text-muted">{t("empty")}</p>
          )}
          <Note>{t("sessionNote")}</Note>
        </>
      )}
    </main>
  );
}
