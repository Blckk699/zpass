"use client";
// The offer page's one primary action (README "Button", "PriceBlock"): ink, large, full width in the buy column.
// The price is shown by the shell next to it, so labels are a verb and its object only ("Купить билет").
import { useState } from "react";
import { useTranslations } from "next-intl";
import { startPurchase } from "@/components/pay/startPurchase";
import { Button } from "@/components/ui/Button";

export function BuyButton({ offerId, label }: { offerId: string; label: string }) {
  const t = useTranslations("offer");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="primary"
        size="lg"
        block
        loading={busy}
        onClick={async () => {
          setBusy(true); setErr(false);
          try { await startPurchase(offerId); } catch { setErr(true); setBusy(false); }
        }}
      >
        {label}
      </Button>
      {err && <p role="alert" className="text-body-sm text-danger">{t("purchaseError")}</p>}
    </div>
  );
}
