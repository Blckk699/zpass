// Spending report under a fundraiser (ticket #9, README "FundTotals" + "SpendRow", artboard Fund): Raised / Spent /
// Remaining as three figures, the spent share on a 4 px bar, then the attached spends as hairline rows.
// Shows amount, day, short txid and label only — never the recipient address. A spend without a label is shown
// as "No description" in amber: hiding it would defeat the report.
import { getLocale, getTranslations } from "next-intl/server";
import { getDb } from "@/db";
import { formatKzt } from "@/components/shell/format";
import { Note } from "@/components/ui/Note";
import { zatToZec } from "@/lib/protocol";
import { getKztPerZec } from "@/lib/rates";
import { shortDay } from "@/app/course/_lib/dates";
import { fundraiserSpends, fundraiserTotals, unattachedSummary } from "@/app/api/spends/spends";
import type { OfferPublic } from "./types";

function zec(zat: number) {
  return (zat < 0 ? "−" : "") + zatToZec(Math.abs(zat));
}

export async function SpendingSlot({ offer }: { offer: OfferPublic }) {
  const t = await getTranslations("spends");
  const locale = await getLocale();
  const db = getDb();
  const totals = fundraiserTotals(db, offer.id);
  const list = fundraiserSpends(db, offer.id);
  const unattached = unattachedSummary(db, offer.organizerId);
  const rate = await getKztPerZec().catch(() => null);
  const kzt = (zat: number) => (rate !== null ? t("approxKzt", { amount: formatKzt(Math.round((zat / 1e8) * rate), locale) }) : null);

  const figs = [
    { key: "raised", zat: totals.raisedZat },
    { key: "spent", zat: totals.spentZat },
    { key: "remaining", zat: totals.remainingZat },
  ] as const;
  const overspent = totals.remainingZat < 0;
  const share = totals.raisedZat > 0 ? Math.min(100, Math.round((totals.spentZat / totals.raisedZat) * 100)) : null;

  return (
    <div className="flex flex-col gap-6">
      {/* Phones: label left, amount right, hairlines between; from sm: three figures in a row. */}
      <dl className="zp-figs max-sm:grid-cols-1 max-sm:gap-0">
        {figs.map(({ key, zat }, i) => (
          <div
            key={key}
            className={`zp-fig max-sm:flex-row max-sm:items-baseline max-sm:justify-between max-sm:gap-4 max-sm:py-3 ${i > 0 ? "max-sm:border-t max-sm:border-line" : "max-sm:pt-0"}`}
          >
            <dt className="zp-fig__k">{t(key)}</dt>
            <dd className="flex min-w-0 flex-col gap-0.5 max-sm:items-end max-sm:text-right">
              <span className={`zp-fig__v max-sm:text-amount ${key === "remaining" && overspent ? "text-warning" : ""}`}>
                {zec(zat)} <span className="text-label text-text-muted">ZEC</span>
              </span>
              {kzt(zat) && <span className="zp-fig__s tabular-nums">{kzt(zat)}</span>}
            </dd>
          </div>
        ))}
      </dl>

      {share !== null && (
        <div className="flex flex-col gap-2">
          <div
            className="zp-bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={share}
            aria-label={t("spentShare", { percent: share })}
          >
            <span className={overspent ? "is-warning" : undefined} style={{ width: `${share}%` }} />
          </div>
          <p className={`text-body-sm tabular-nums ${overspent ? "text-warning" : "text-text-muted"}`}>
            {overspent ? t("overspent") : t("spentShare", { percent: share })}
          </p>
        </div>
      )}

      {list.length === 0 ? (
        <p className="text-text-muted">{t("empty")}</p>
      ) : (
        <ul className="zp-list" aria-label={t("listTitle")}>
          {list.map((s) => (
            <li key={`${s.txid}:${s.outindex}`} className="items-start">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className={s.label ? "break-words" : "text-warning"}>{s.label ?? t("noDescription")}</p>
                <p className="t-code text-text-muted">
                  {shortDay(s.at, locale)}
                  {!s.confirmed && ` · ${t("pending")}`}
                  {" · "}
                  <span title={s.txid} aria-label={`${t("txid")} ${s.txid}`}>
                    {s.txid.slice(0, 4)}…{s.txid.slice(-4)}
                  </span>
                </p>
              </div>
              <p className="zp-amt">
                <span>−{zatToZec(s.amountZat)} ZEC</span>
                {kzt(s.amountZat) && <small>{kzt(s.amountZat)}</small>}
              </p>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2">
        {unattached.count > 0 && (
          <p className="text-body-sm">{t("unattached", { count: unattached.count, amount: zatToZec(unattached.amountZat) })}</p>
        )}
        <Note>{t("totalsNote")} {t("viewingKeyNote")}</Note>
        {rate !== null && <Note>{t("testnetNote")}</Note>}
      </div>
    </div>
  );
}
