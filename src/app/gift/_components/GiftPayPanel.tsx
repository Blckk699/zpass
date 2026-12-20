"use client";
// /pay, paid, for a pass bought as a gift (#42): instead of "save your backup link", one step to the gift card.
import { useTranslations } from "next-intl";
import { ButtonLink, Note } from "@/components/ui";

export function GiftPayPanel({ orderId }: { orderId: string }) {
  const t = useTranslations("gift.pay");
  return (
    <section className="zp-block zp-block--accent gap-5" aria-labelledby="gift-ready-title">
      <h2 id="gift-ready-title" className="text-display-md text-balance">{t("title")}</h2>
      <p className="zp-measure text-body-lg">{t("body")}</p>
      <ButtonLink href={`/gift/${encodeURIComponent(orderId)}/send`} variant="primary" size="lg" block>
        {t("cta")}
      </ButtonLink>
      <Note>{t("note")}</Note>
    </section>
  );
}

/** A line under the QR while a gift is being paid for. */
export function GiftAwaitingNote() {
  const t = useTranslations("gift.pay");
  return <Note>{t("awaiting")}</Note>;
}

/** /p for a pass this browser bought as a gift: one line and the way to the gift card. */
export function GiftPassNote({ orderId }: { orderId: string }) {
  const t = useTranslations("gift.pass");
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <p className="text-body text-text-muted">{t("body")}</p>
      <ButtonLink href={`/gift/${encodeURIComponent(orderId)}/send`} variant="text">{t("cta")}</ButtonLink>
    </div>
  );
}
