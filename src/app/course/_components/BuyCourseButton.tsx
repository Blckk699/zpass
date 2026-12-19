"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { startPurchase } from "@/components/pay/startPurchase";
import { Button } from "@/components/ui/Button";

/** The course offer's one primary action. The label never repeats the price: the shell shows it. */
export function BuyCourseButton({ offerId, offerTitle, label }: { offerId: string; offerTitle: string; label: string }) {
  const t = useTranslations("course");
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
          setBusy(true);
          setErr(false);
          try {
            await startPurchase(offerId, undefined, { offerTitle });
          } catch {
            setErr(true);
            setBusy(false);
          }
        }}
      >
        {label}
      </Button>
      {err && <p role="alert" className="text-body-sm text-danger">{t("purchaseError")}</p>}
    </div>
  );
}
