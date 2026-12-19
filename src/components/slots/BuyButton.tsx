"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { startPurchase } from "@/components/pay/startPurchase";

// Shell-owned helper used by placeholder slots; domains may replace it in their slot.
export function BuyButton({ offerId, label }: { offerId: string; label: string }) {
  const t = useTranslations("offer");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  return (
    <div>
      <button
        type="button"
        className="btn-primary w-full sm:w-auto"
        disabled={busy}
        onClick={async () => {
          setBusy(true); setErr(false);
          try { await startPurchase(offerId); } catch { setErr(true); setBusy(false); }
        }}
      >
        {busy ? t("starting") : label}
      </button>
      {err && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">{t("purchaseError")}</p>}
    </div>
  );
}
