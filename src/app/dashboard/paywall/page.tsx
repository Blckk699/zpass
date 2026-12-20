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
      <div className="flex flex-col gap-3">
        <Link href="/dashboard" className="text-label text-text-muted">{t("back")}</Link>
        <h1 className="text-display-md lg:text-display-lg">{t("title")}</h1>
        <p className="max-w-[44em] text-body-lg text-text-muted">{t("intro")}</p>
        <ButtonLink href="/dashboard/new/course" variant="primary" className="self-start">{t("create")}</ButtonLink>
      </div>

      {items.length === 0 ? (
        <p className="zp-panel text-body-lg text-text-muted">{t("empty")}</p>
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
