// Spending report under a fundraiser (ticket #9): Raised / Spent / Remaining and the attached spends.
// Shows amount, day, short txid and label only — never the recipient address.
import { getLocale, getTranslations } from "next-intl/server";
import { getDb } from "@/db";
import { formatKzt } from "@/components/shell/format";
import { zatToZec } from "@/lib/protocol";
import { getKztPerZec } from "@/lib/rates";
import { fundraiserSpends, fundraiserTotals, unattachedSummary } from "@/app/api/spends/spends";
import type { OfferPublic } from "./types";

const intlTag = (locale: string) => (locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB");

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
  const day = new Intl.DateTimeFormat(intlTag(locale), { dateStyle: "medium", timeZone: "Asia/Almaty" });

  const tiles = [
    { key: "raised", zat: totals.raisedZat },
    { key: "spent", zat: totals.spentZat },
    { key: "remaining", zat: totals.remainingZat },
  ] as const;

  return (
    <div>
      <dl className="grid grid-cols-3 gap-2 sm:gap-3">
        {tiles.map(({ key, zat }) => (
          <div key={key} className="card p-3 sm:p-4">
            <dt className="text-xs text-muted">{t(key)}</dt>
            <dd className="mt-1 font-semibold tabular-nums sm:text-lg">{zec(zat)} <span className="text-xs font-normal text-muted">ZEC</span></dd>
            {rate !== null && (
              <dd className="text-xs text-muted tabular-nums">
                {t("approxKzt", { amount: formatKzt(Math.round((zat / 1e8) * rate), locale) })}
              </dd>
            )}
          </div>
        ))}
      </dl>

      {list.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{t("empty")}</p>
      ) : (
        <ul className="mt-4 divide-y divide-border card" aria-label={t("listTitle")}>
          {list.map((s) => (
            <li key={`${s.txid}:${s.outindex}`} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 p-4">
              <p className={`min-w-0 flex-1 ${s.label ? "" : "italic text-muted"}`}>{s.label ?? t("noDescription")}</p>
              <span className="font-semibold tabular-nums">−{zatToZec(s.amountZat)} ZEC</span>
              <span className="w-full text-xs text-muted sm:w-auto">
                {day.format(new Date(s.at))}
                {!s.confirmed && ` · ${t("pending")}`}
                {" · "}
                <span className="font-mono" title={s.txid} aria-label={`${t("txid")} ${s.txid}`}>
                  {s.txid.slice(0, 8)}…{s.txid.slice(-4)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {unattached.count > 0 && (
        <p className="mt-3 text-sm text-muted">
          {t("unattached", { count: unattached.count, amount: zatToZec(unattached.amountZat) })}
        </p>
      )}
      <p className="mt-3 text-xs text-muted">{t("viewingKeyNote")}</p>
      {rate !== null && <p className="mt-1 text-xs text-muted">{t("testnetNote")}</p>}
    </div>
  );
}
