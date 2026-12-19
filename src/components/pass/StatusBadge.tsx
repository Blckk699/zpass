"use client";
// README "Status": a dot and a word, never a pill. Order status words come from `common.status`.
import { useTranslations } from "next-intl";
import { Status } from "@/components/ui";

export type PassStatus = "awaiting" | "seen" | "paid" | "underpaid" | "unknown";

export function StatusBadge({ status, donation, className }: { status: PassStatus; donation?: boolean; className?: string }) {
  const t = useTranslations("common.status");
  const tp = useTranslations("pass");
  switch (status) {
    case "paid":
      return <Status kind="paid" className={className}>{donation ? tp("donation") : t("paid")}</Status>;
    case "seen":
      return <Status kind="seen" className={className}>{t("confirming")}</Status>;
    case "underpaid":
      return <Status kind="underpaid" className={className}>{t("underpaid")}</Status>;
    case "awaiting":
      return <Status kind="awaiting" className={className}>{t("awaiting")}</Status>;
    default:
      return <Status kind="expired" className={className}>{tp("unknown")}</Status>;
  }
}
