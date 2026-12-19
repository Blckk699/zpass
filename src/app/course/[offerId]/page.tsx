// /course/<offerId>: the course content, only with a live access session (cookie set by /c after signing).
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { ACCESS_COOKIE } from "@/lib/challenges";
import { getCourseContent, getCourseMeta } from "../_lib/content";
import { Markdown } from "../_components/Markdown";
import { OpenCourseButton } from "../_components/OpenCourseButton";

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function CoursePage({ params }: PageProps<"/course/[offerId]">) {
  const { offerId } = await params;
  const meta = getCourseMeta(offerId);
  if (!meta) notFound();
  const t = await getTranslations("course");
  const content = getCourseContent(offerId, (await cookies()).get(ACCESS_COOKIE)?.value);

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-12">
      <p className="text-sm font-medium text-accent-strong">{t("label")}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{meta.title}</h1>

      {!content ? (
        <section className="mt-8 card p-5">
          <h2 className="text-lg font-semibold">{t("locked.title")}</h2>
          <p className="mt-2 text-muted">{t("locked.body")}</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
            <OpenCourseButton offerId={meta.id} primary short />
            <Link href={`/o/${meta.slug}`} className="btn-secondary w-full sm:w-auto">{t("locked.toOffer")}</Link>
          </div>
        </section>
      ) : content.kind === "page" ? (
        <article className="mt-8"><Markdown source={content.markdown} /></article>
      ) : content.kind === "file" ? (
        <section className="mt-8 card p-5">
          <p className="text-muted">{t("file.intro")}</p>
          <p className="mt-2 break-all font-medium">{content.fileName}</p>
          {/* Plain link: the browser downloads it with the httpOnly cookie. */}
          <a href={`/api/offers/${meta.id}/content`} className="btn-primary mt-4 w-full sm:w-auto" download>
            {t("file.download")}
          </a>
        </section>
      ) : content.kind === "link" ? (
        <section className="mt-8 card p-5">
          <p className="text-muted">{t("link.intro")}</p>
          <p className="mt-2 break-all font-mono text-sm">{content.url}</p>
          <a href={content.url} target="_blank" rel="noopener noreferrer nofollow" className="btn-primary mt-4 w-full sm:w-auto">
            {t("link.open")}
          </a>
        </section>
      ) : (
        <p className="mt-8 text-muted">{t("empty")}</p>
      )}

      {content && <p className="mt-10 text-xs text-muted">{t("sessionNote")}</p>}
    </main>
  );
}
