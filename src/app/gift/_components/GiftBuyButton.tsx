"use client";
// "Buy as a gift" (#42): the same purchase as the primary button, but the stored pass is marked as a gift,
// so after payment /pay leads to the gift card instead of the backup step. A quiet text button under the primary.
import { useState } from "react";
import { useTranslations } from "next-intl";
import { startPurchase } from "@/components/pay/startPurchase";
import { Button } from "@/components/ui/Button";

export function GiftBuyButton({ offerId, offerTitle }: { offerId: string; offerTitle?: string }) {
  const t = useTranslations("gift.buy");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        variant="text"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          setErr(false);
          try {
            await startPurchase(offerId, undefined, { offerTitle, gift: true });
          } catch {
            setErr(true);
            setBusy(false);
          }
        }}
      >
        {t("label")}
      </Button>
      <p className="text-body-sm text-text-muted">{t("hint")}</p>
      {err && <p role="alert" className="text-body-sm text-danger">{t("error")}</p>}
    </div>
  );
}
