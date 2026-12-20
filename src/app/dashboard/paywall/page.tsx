// /dashboard/paywall: the organizer's paid items (#43) — every course offer, with its in-page reader link,
// a plain HTML button for their own site, and how many were paid. New items are made with the course form.
import Link from "next/link";
import { headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { getOrganizer } from "@/lib/session";
import { formatKzt } from "@/components/shell/format";
import { ButtonLink, Note } from "@/components/ui";
import { embedSnippet, organizerItems } from "@/app/r/_lib/paywall";
import { CopyField } from "./CopyField";
import { PageHead } from "@/app/dashboard/_components/PageHead";
import { EmptyVignette } from "@/components/art/pages";

export const dynamic = "force-dynamic";

/** Public origin for links: ZPASS_PUBLIC_URL in production, else the request host (dev). */
async function publicOrigin(): Promise<string> {
  const fromEnv = process.env.ZPASS_PUBLIC_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function PaywallDashboardPage() {
  const t = await getTranslations("paywall.dash");
  const org = await getOrganizer();
  if (!org) {
    return (
      <main className="zp-panel zp-center !gap-4">
        <h1 className="text-display-md">{t("title")}</h1>
        <p className="text-text-muted">{t("loggedOut")}</p>
        <p><Link href="/dashboard">{t("back")}</Link></p>
      </main>
    );
  }
  const locale = await getLocale();
  const origin = await publicOrigin();
  const items = organizerItems(org.id);

  return (
    <main className="flex flex-col gap-8">
      <PageHead
        back={t("back")}
        title={t("title")}
        lead={t("intro")}
        action={<ButtonLink href="/dashboard/new/course" variant="primary" size="lg" className="max-sm:w-full">{t("create")}</ButtonLink>}
      />

      {items.length === 0 ? (
        <div className="zp-panel !flex-row flex-wrap items-center justify-between !gap-6 overflow-hidden">
          <p className="min-w-0 flex-1 basis-[22rem] max-w-[40rem] text-body-lg text-text-muted">{t("empty")}</p>
          <EmptyVignette label={t("title")} count="0" icon="doc" className="max-md:hidden" />
        </div>
      ) : (
        <ul className="flex flex-col gap-6">
          {items.map((it) => (
            <li key={it.id} className="zp-panel flex flex-col gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="text-title-md break-words">{it.title}</h2>
                <span className="text-body-strong">
                  {it.priceKzt != null ? formatKzt(it.priceKzt, locale) : "—"} · {t("paid", { count: it.paid })}
                </span>
              </div>
              {it.kind && <p className="text-body-sm text-text-muted">{t(`kind.${it.kind}`)}</p>}
              <CopyField label={t("readerLink")} value={`${origin}/r/${encodeURIComponent(it.slug)}`} />
              <CopyField label={t("embed")} value={embedSnippet(origin, it.slug, t("embedLabel"))} />
              <div className="flex flex-wrap gap-x-4">
                <ButtonLink href={`/r/${encodeURIComponent(it.slug)}`} variant="text">{t("openReader")}</ButtonLink>
                <ButtonLink href={`/o/${encodeURIComponent(it.slug)}`} variant="text">{t("openOffer")}</ButtonLink>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Note>{t("embedNote")}</Note>
    </main>
  );
}
