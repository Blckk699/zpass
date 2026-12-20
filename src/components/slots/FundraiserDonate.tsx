"use client";
// Fundraiser UI (ticket #8, README "FundTotals", "AmountInput", "DonationRow", artboard Fund): one big "Raised"
// figure, a 4 px bar toward the goal, the tenge amount on an underline with ≤3 presets and one ink button, then the
// public feed as hairline rows (pass number · amount · day). Rows whose pass number matches a pass stored in this
// browser carry the gold "Your donation" mark; the match happens only here, the server never learns it.
import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { startPurchase } from "@/components/pay/startPurchase";
import { formatKzt } from "@/components/shell/format";
import { AmountInput } from "@/components/ui/AmountInput";
import { Button } from "@/components/ui/Button";
import { Note } from "@/components/ui/Note";
import { PassNumber, YoursMark } from "@/components/ui/PassNumber";
import { Rows } from "@/components/ui/Table";
import { getPassesForOffer } from "@/lib/pass-store";
import { fingerprint, zatToZec } from "@/lib/protocol";
import { shortDay } from "@/app/course/_lib/dates";
import type { FundraiserFeed } from "@/app/api/fundraisers/feed";

const PRESETS = [1000, 5000, 10000];
const DEFAULT_KZT = "5000"; // pre-selected, so the Donate button is live as soon as the page loads
const MIN_KZT = 100; // MIN_DONATION_KZT in src/lib/orders.ts (server-only module)
const POLL_MS = 15_000;
const UTC5_MS = 5 * 60 * 60 * 1000;

/** `day` is already the UTC+5 calendar day ("2026-12-19"): "today" or "19 дек". */
function formatDay(day: string, locale: string, todayLabel: string) {
  if (day === new Date(Date.now() + UTC5_MS).toISOString().slice(0, 10)) return todayLabel;
  // 07:00 UTC is noon in UTC+5: the same calendar day.
  return shortDay(Date.parse(`${day}T07:00:00Z`), locale);
}

export function FundraiserDonate({
  offerId,
  offerTitle,
  initial,
}: {
  offerId: string;
  offerTitle?: string;
  initial: FundraiserFeed | null;
}) {
  const t = useTranslations("fundraiser");
  const locale = useLocale();
  const [feed, setFeed] = useState(initial);
  const [feedError, setFeedError] = useState(false);
  const [mine, setMine] = useState<Set<string>>(new Set());

  // Fingerprints of passes for this fundraiser held in this browser.
  useEffect(() => {
    let alive = true;
    getPassesForOffer(offerId)
      .then((ps) => alive && setMine(new Set(ps.map((p) => fingerprint(p.pubkeyHex)))))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [offerId]);

  // Refresh from the API (it triggers a wallet sync), then poll while the tab is visible.
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const res = await fetch(`/api/fundraisers/${offerId}/feed`, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as FundraiserFeed;
        if (alive) { setFeed(data); setFeedError(false); }
      } catch {
        if (alive) setFeedError(true);
      }
    };
    load();
    const id = setInterval(load, POLL_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [offerId]);

  const donations = useMemo(() => feed?.donations ?? [], [feed]);
  const myRows = donations.filter((d) => mine.has(d.fingerprint)).length;
  const pending = mine.size > 0 && [...mine].some((fp) => !donations.some((d) => d.fingerprint === fp));

  const goal = feed?.goalKzt ?? null;
  const raisedKzt = feed?.raisedKztApprox ?? null;
  const percent = goal && raisedKzt != null ? Math.min(100, Math.floor((raisedKzt / goal) * 100)) : null;
  const rate = feed?.rateKzt ?? null;
  const count = feed?.count ?? 0;
  const sub = [raisedKzt != null ? t("approxKzt", { amount: formatKzt(raisedKzt, locale) }) : null, t("donations", { count })]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex flex-col gap-10">
      {/* FundTotals: the raised figure is the headline of the slot. */}
      <div className="flex flex-col gap-4">
        <div className="zp-fig zp-fig--lead">
          <span className="zp-fig__k">{t("raised")}</span>
          <span className="zp-fig__v break-all">
            {zatToZec(feed?.raisedZat ?? 0)}<span className="ml-2 text-title-md text-text-muted">ZEC</span>
          </span>
          <span className="text-caption text-text-muted tabular-nums">{sub}</span>
        </div>
        {goal != null && percent != null && (
          <div className="flex flex-col gap-2">
            <div
              className="zp-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-label={t("ofGoal", { percent, goal: formatKzt(goal, locale) })}
            >
              <span style={{ width: `${percent}%` }} />
            </div>
            <p className="text-body-sm text-text-muted tabular-nums">{t("ofGoal", { percent, goal: formatKzt(goal, locale) })}</p>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3">
        <DonateForm offerId={offerId} offerTitle={offerTitle} rate={rate} />
        <Note>{t("privacy")}</Note>
      </div>

      {/* Public feed (DonationRow). */}
      <section aria-labelledby={`feed-${offerId}`} className="zp-sec">
        <h2 id={`feed-${offerId}`}>{t("feedTitle")}</h2>
        {feedError && <p role="status" className="text-body-sm text-warning">{t("feedError")}</p>}
        {pending && <Note>{t("pendingHint")}</Note>}
        {donations.length === 0 ? (
          <p className="text-text-muted">{t("feedEmpty")}</p>
        ) : (
          <Rows>
            {donations.map((d, i) => {
              const isMine = mine.has(d.fingerprint);
              const kzt = rate != null ? t("approxKzt", { amount: formatKzt(Math.round((d.amountZat / 1e8) * rate), locale) }) : null;
              return (
                <li key={`${d.fingerprint}-${i}`} data-mine={isMine || undefined} className="items-start">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <PassNumber value={d.fingerprint} />
                    {isMine && <YoursMark>{t("yours")}</YoursMark>}
                  </div>
                  <p className="zp-amt">
                    <span>{zatToZec(d.amountZat)} ZEC</span>
                    <small>{[kzt, formatDay(d.day, locale, t("today"))].filter(Boolean).join(" · ")}</small>
                  </p>
                </li>
              );
            })}
          </Rows>
        )}
        {myRows > 0 && <Note>{t("yoursNote")}</Note>}
      </section>
    </div>
  );
}

function DonateForm({ offerId, offerTitle, rate }: { offerId: string; offerTitle?: string; rate: number | null }) {
  const t = useTranslations("fundraiser");
  const locale = useLocale();
  const [amount, setAmount] = useState(DEFAULT_KZT);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const n = Number(amount);
  const valid = amount !== "" && Number.isInteger(n) && n >= MIN_KZT;
  const tooSmall = amount !== "" && n < MIN_KZT;
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid) return;
        setBusy(true);
        setErr(false);
        try {
          await startPurchase(offerId, n, { offerTitle });
        } catch {
          setErr(true);
          setBusy(false);
        }
      }}
    >
      <AmountInput
        label={t("amount")}
        name="amountKzt"
        value={amount}
        onChange={setAmount}
        kztPerZec={rate}
        presets={PRESETS}
        min={MIN_KZT}
        locale={locale}
        error={tooSmall ? t("minAmount", { amount: formatKzt(MIN_KZT, locale) }) : undefined}
      />
      <Button type="submit" variant="primary" size="lg" block className="sm:w-auto sm:self-start sm:min-w-56" disabled={!valid} loading={busy}>
        {t("donate")}
      </Button>
      {err && <p role="alert" className="text-body-sm text-danger">{t("donateError")}</p>}
    </form>
  );
}
