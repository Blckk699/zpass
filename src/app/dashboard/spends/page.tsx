// /dashboard/spends — the organizer's outgoing payments: attach each to a fundraiser and label it (ticket #9).
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { getDb } from "@/db";
import { getOrganizer } from "@/lib/session";
import { syncIfStale } from "@/lib/sync";
import { zatToZec } from "@/lib/protocol";
import { LABEL_MAX, organizerFundraisers, organizerSpends } from "@/app/api/spends/spends";
import { SpendRow } from "./SpendRow";

export const dynamic = "force-dynamic";

const intlTag = (locale: string) => (locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB");

export default async function SpendsDashboardPage() {
  const t = await getTranslations("spends");
  const org = await getOrganizer();
  if (!org) {
    return (
      <main className="max-w-xl">
        <h1 className="text-3xl font-semibold tracking-tight">{t("dashTitle")}</h1>
        <p className="mt-3 text-muted">{t("loggedOut")}</p>
        <Link href="/dashboard" className="mt-4 inline-block text-accent-strong underline underline-offset-4">{t("back")}</Link>
      </main>
    );
  }

  await syncIfStale(org.id, 10_000); // never throws; shows what is in the DB if zecd is unreachable
  const db = getDb();
  const spends = organizerSpends(db, org.id);
  const fundraisers = organizerFundraisers(db, org.id);
  const locale = await getLocale();
  const day = new Intl.DateTimeFormat(intlTag(locale), { dateStyle: "medium", timeZone: "Asia/Almaty" });

  return (
    <main>
      <Link href="/dashboard" className="text-sm text-accent-strong underline underline-offset-4">{t("back")}</Link>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">{t("dashTitle")}</h1>
      <p className="mt-2 max-w-2xl text-muted">{t("dashIntro")}</p>
      {fundraisers.length === 0 && <p className="mt-4 text-sm text-muted">{t("noFundraisers")}</p>}

      {spends.length === 0 ? (
        <p className="mt-8 card p-5 text-muted">{t("dashEmpty")}</p>
      ) : (
        <ul className="mt-8 flex flex-col gap-3">
          {spends.map((s) => (
            <SpendRow
              key={`${s.txid}:${s.outindex}`}
              txid={s.txid}
              outindex={s.outindex}
              amount={zatToZec(s.amountZat)}
              day={day.format(new Date(s.at))}
              confirmed={s.confirmed}
              offerId={s.offerId}
              label={s.label}
              fundraisers={fundraisers.map((f) => ({ id: f.id, title: f.title }))}
              max={LABEL_MAX}
            />
          ))}
        </ul>
      )}
    </main>
  );
}
