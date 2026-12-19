"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { startPurchase } from "@/components/pay/startPurchase";

export function FundraiserDonate({ offerId }: { offerId: string }) {
  const t = useTranslations("offer");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const n = Number(amount);
  const valid = Number.isInteger(n) && n > 0;
  return (
    <form
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid) return;
        setBusy(true); setErr(false);
        try { await startPurchase(offerId, n); } catch { setErr(true); setBusy(false); }
      }}
    >
      <label className="flex-1 text-sm font-medium">
        {t("donationAmount")}
        <div className="mt-1 flex items-center rounded-xl border border-border bg-surface px-3 focus-within:outline-2 focus-within:outline-accent-strong">
          <input
            inputMode="numeric" value={amount} placeholder="5000"
            onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
            className="h-11 w-full bg-transparent text-base outline-none"
          />
          <span aria-hidden className="text-muted">₸</span>
        </div>
      </label>
      <button type="submit" className="btn-primary" disabled={!valid || busy}>{busy ? t("starting") : t("donate")}</button>
      {err && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{t("purchaseError")}</p>}
    </form>
  );
}
