"use client";
// Fundraiser UI (ticket #8): progress toward the goal, donate form and the public feed. Rows whose fingerprint
// matches a pass stored in this browser are highlighted; the match happens only here, the server never learns it.
import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { startPurchase } from "@/components/pay/startPurchase";
import { formatKzt } from "@/components/shell/format";
import { getPassesForOffer } from "@/lib/pass-store";
import { fingerprint, zatToZec } from "@/lib/protocol";
import type { FundraiserFeed } from "@/app/api/fundraisers/feed";

const PRESETS = [1000, 5000, 10000];
const MIN_KZT = 100; // MIN_DONATION_KZT in src/lib/orders.ts (server-only module)
const POLL_MS = 15_000;

function localeTag(locale: string) {
  return locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB";
}

function formatDay(day: string, locale: string) {
  // `day` is already the UTC+5 calendar day; format it as a date without shifting it again.
  // Browsers' kk-KZ data renders "2026 M12 19", so Kazakh gets the local numeric form.
  if (locale === "kk") return day.split("-").reverse().join(".");
  return new Intl.DateTimeFormat(localeTag(locale), { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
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

  return (
    <div className="flex flex-col gap-6">
      {/* Totals and progress */}
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted">{t("raised")}</p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-3xl font-semibold tabular-nums">{zatToZec(feed?.raisedZat ?? 0)} ZEC</span>
          {raisedKzt != null && (
            <span className="text-muted tabular-nums">{t("approxKzt", { amount: formatKzt(raisedKzt, locale) })}</span>
          )}
        </p>
        {goal != null && percent != null && (
          <div className="mt-3">
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-label={t("ofGoal", { percent, goal: formatKzt(goal, locale) })}
              className="h-2.5 w-full overflow-hidden rounded-full bg-border/60"
            >
              <div className="h-full rounded-full bg-accent-strong transition-[width] duration-500" style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-1.5 text-sm text-muted tabular-nums">{t("ofGoal", { percent, goal: formatKzt(goal, locale) })}</p>
          </div>
        )}
        <p className="mt-2 text-sm text-muted">{t("donations", { count: feed?.count ?? 0 })}</p>
      </div>

      <DonateForm offerId={offerId} offerTitle={offerTitle} />

      <p className="text-xs text-muted">{t("privacy")}</p>

      {/* Public feed */}
      <section aria-labelledby={`feed-${offerId}`}>
        <h3 id={`feed-${offerId}`} className="text-sm font-semibold">{t("feedTitle")}</h3>
        {myRows > 0 && <p className="mt-1 text-sm text-accent-strong">{t("yourCount", { count: myRows })}</p>}
        {pending && <p className="mt-1 text-sm text-muted">{t("pendingHint")}</p>}
        {feedError && <p role="status" className="mt-1 text-sm text-red-700 dark:text-red-400">{t("feedError")}</p>}
        {donations.length === 0 ? (
          <p className="mt-2 text-sm text-muted">{t("feedEmpty")}</p>
        ) : (
          <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
            {donations.map((d, i) => {
              const isMine = mine.has(d.fingerprint);
              return (
                <li
                  key={`${d.fingerprint}-${i}`}
                  className={`flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2.5 text-sm ${isMine ? "bg-accent-strong/10" : ""}`}
                  data-mine={isMine || undefined}
                >
                  <span className="font-medium tabular-nums">{zatToZec(d.amountZat)} ZEC</span>
                  {rate != null && (
                    <span className="text-muted tabular-nums">{t("approxKzt", { amount: formatKzt(Math.round((d.amountZat / 1e8) * rate), locale) })}</span>
                  )}
                  <span className="text-muted">{formatDay(d.day, locale)}</span>
                  <code className="font-mono text-xs text-muted">{t("fingerprint", { fp: d.fingerprint })}</code>
                  {isMine && <span className="ml-auto font-medium text-accent-strong">{t("yours")}</span>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function DonateForm({ offerId, offerTitle }: { offerId: string; offerTitle?: string }) {
  const t = useTranslations("fundraiser");
  const locale = useLocale();
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const n = Number(amount);
  const valid = amount !== "" && Number.isInteger(n) && n >= MIN_KZT;
  return (
    <form
      className="flex flex-col gap-3"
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
      <div role="group" aria-label={t("presets")} className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={n === p}
            onClick={() => setAmount(String(p))}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium tabular-nums transition-colors ${
              n === p ? "border-accent-strong bg-accent-strong/10 text-foreground" : "border-border hover:border-accent-strong"
            }`}
          >
            {formatKzt(p, locale)}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex-1 text-sm font-medium">
          {t("amount")}
          <div className="mt-1 flex items-center rounded-xl border border-border bg-surface px-3 focus-within:outline-2 focus-within:outline-accent-strong">
            <input
              name="amountKzt"
              inputMode="numeric"
              autoComplete="off"
              value={amount}
              placeholder="5000"
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 8))}
              className="h-11 w-full bg-transparent text-base outline-none"
            />
            <span aria-hidden className="text-muted">₸</span>
          </div>
        </label>
        <button type="submit" className="btn-primary" disabled={!valid || busy}>
          {busy ? t("starting") : t("donate")}
        </button>
      </div>
      {amount !== "" && n < MIN_KZT && <p className="text-sm text-muted">{t("minAmount", { amount: formatKzt(MIN_KZT, locale) })}</p>}
      {err && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{t("donateError")}</p>}
    </form>
  );
}
