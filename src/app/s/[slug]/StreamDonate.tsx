"use client";
// Donate form for a streamer page (#36): amount in tenge (with presets), optional message with a live counter, one
// primary button. startPurchase creates the pass key in this browser and puts the message into the order's memo.
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { startPurchase, PurchaseError } from "@/components/pay/startPurchase";
import { formatKzt } from "@/components/shell/format";
import { AmountInput } from "@/components/ui/AmountInput";
import { Button } from "@/components/ui/Button";
import { Field, Textarea } from "@/components/ui/Field";
import { DONOR_MESSAGE_MAX_CHARS, sanitizeDonorMessage } from "@/lib/stream-message";

const PRESETS = [500, 1000, 5000];
const MIN_KZT = 100; // MIN_DONATION_KZT in src/lib/orders.ts

export function StreamDonate({ offerId, offerTitle, rate }: { offerId: string; offerTitle: string; rate: number | null }) {
  const t = useTranslations("stream");
  const locale = useLocale();
  const [amount, setAmount] = useState("1000");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<"errMessage" | "donateError" | null>(null);
  const n = Number(amount);
  const tooSmall = amount !== "" && n < MIN_KZT;
  const msg = sanitizeDonorMessage(message);
  const chars = [...message.trim()].length;
  const valid = amount !== "" && Number.isInteger(n) && n >= MIN_KZT && msg.ok;

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!valid || !msg.ok) return;
        setBusy(true);
        setErr(null);
        try {
          await startPurchase(offerId, n, { offerTitle, message: msg.message ?? undefined });
        } catch (e2) {
          setErr(e2 instanceof PurchaseError && e2.code === "bad_message" ? "errMessage" : "donateError");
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
      <Field
        label={t("message")}
        hint={t("messageHint", { left: Math.max(0, DONOR_MESSAGE_MAX_CHARS - chars), max: DONOR_MESSAGE_MAX_CHARS })}
        error={!msg.ok ? t("errMessage") : undefined}
      >
        {(p) => (
          <Textarea
            {...p}
            name="message"
            rows={3}
            value={message}
            maxLength={DONOR_MESSAGE_MAX_CHARS + 20}
            placeholder={t("messagePlaceholder")}
            onChange={(e) => setMessage(e.target.value)}
          />
        )}
      </Field>
      <Button type="submit" variant="primary" size="lg" block disabled={!valid} loading={busy}>
        {t("donate")}
      </Button>
      {err && <p role="alert" className="text-body-sm text-danger">{t(err)}</p>}
    </form>
  );
}
