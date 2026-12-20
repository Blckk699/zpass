// /dashboard/spends — the organizer's outgoing payments: attach each to a fundraiser and label it (ticket #9).
// Design v2 (README "SpendRow" / "Table"): a frameless table with the fundraiser select and the description on
// underlines in each row; the row being edited shows the one primary sm "Save". Below `lg` rows stack.
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { getDb } from "@/db";
import { getOrganizer } from "@/lib/session";
import { syncIfStale } from "@/lib/sync";
import { zatToZec } from "@/lib/protocol";
import { Note, Table } from "@/components/ui";
import { LABEL_MAX, organizerFundraisers, organizerSpends } from "@/app/api/spends/spends";
import { SpendRow } from "./SpendRow";

export const dynamic = "force-dynamic";

const intlTag = (locale: string) => (locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB");

export default async function SpendsDashboardPage() {
  const t = await getTranslations("spends");
  const td = await getTranslations("dashboard.spendsPage");
  const org = await getOrganizer();
  if (!org) {
    return (
      <main className="zp-panel zp-center !gap-4">
        <h1 className="text-display-md">{t("dashTitle")}</h1>
        <p className="text-text-muted">{t("loggedOut")}</p>
        <p><Link href="/dashboard">{t("back")}</Link></p>
      </main>
    );
  }

  await syncIfStale(org.id, 10_000); // never throws; shows what is in the DB if zecd is unreachable
  const db = getDb();
  const spends = organizerSpends(db, org.id);
  const fundraisers = organizerFundraisers(db, org.id);
  const locale = await getLocale();
  const day = new Intl.DateTimeFormat(intlTag(locale), { dateStyle: "medium", timeZone: "Asia/Almaty" });
  const blank = spends.filter((s) => s.offerId && !s.label?.trim()).length;

  return (
    <main className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Link href="/dashboard" className="text-label text-text-muted">{t("back")}</Link>
        <h1 className="text-display-md lg:text-display-lg">{t("dashTitle")}</h1>
        <p className="max-w-[44em] text-body-lg text-text-muted">{t("dashIntro")}</p>
        {fundraisers.length === 0 && (
          <Note>
            {t("noFundraisers")} <Link href="/dashboard/new/fundraiser">{td("createFundraiser")}</Link>
          </Note>
        )}
      </div>

      {blank > 0 && <Note tone="alert">{td("blankAlert", { count: blank })}</Note>}

      {spends.length === 0 ? (
        <p className="zp-panel text-body-lg text-text-muted">{t("dashEmpty")}</p>
      ) : (
        <Table className="max-lg:block">
          <thead className="max-lg:hidden">
            <tr>
              <th scope="col" className="num">{td("colAmount")}</th>
              <th scope="col">{td("colTx")}</th>
              <th scope="col">{td("colFundraiser")}</th>
              <th scope="col" className="w-full">{td("colLabel")}</th>
              <th scope="col" className="act">{td("colState")}</th>
            </tr>
          </thead>
          <tbody className="max-lg:block">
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
          </tbody>
        </Table>
      )}
    </main>
  );
}
