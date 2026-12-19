"use client";
import { useTranslations } from "next-intl";

export type PassStatus = "awaiting" | "seen" | "paid" | "underpaid" | "unknown";

const STYLES: Record<PassStatus, string> = {
  awaiting: "bg-amber-100 text-amber-900",
  seen: "bg-sky-100 text-sky-900",
  paid: "bg-emerald-100 text-emerald-900",
  underpaid: "bg-red-100 text-red-900",
  unknown: "bg-zinc-100 text-zinc-700",
};

export function StatusBadge({ status }: { status: PassStatus }) {
  const t = useTranslations("pass");
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-sm font-medium ${STYLES[status]}`}>
      {t(`status.${status}`)}
    </span>
  );
}
