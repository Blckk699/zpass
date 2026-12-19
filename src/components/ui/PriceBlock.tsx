// README "PriceBlock": tenge big (Golos, never mono), ≈ ZEC under it in mono. BuyBar = the sticky phone bar (price + one button).
import type { ReactNode } from "react";
import { cx } from "./cx";

export function PriceBlock({
  kzt,
  zec,
  size = "bar",
  className,
}: {
  /** Already formatted tenge, e.g. formatKzt(5000, locale) → "5 000 ₸". */
  kzt: ReactNode;
  /** ZEC equivalent without "≈" and unit, e.g. "0.01584862". */
  zec?: string | null;
  /** bar = 24/30 (buy bar); lg = 44/48 (desktop right column). */
  size?: "bar" | "lg";
  className?: string;
}) {
  return (
    <div className={cx("zp-price", size === "lg" && "zp-price--lg", className)}>
      <span className="zp-price__kzt">{kzt}</span>
      {zec && <span className="zp-price__zec">≈ {zec} ZEC</span>}
    </div>
  );
}

/** Sticky bottom bar on phones: a 1 px line on top, price left, the primary button right. Nothing else. */
export function BuyBar({ price, children, className }: { price: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cx("zp-buybar", className)}>
      {price}
      <div className="shrink-0">{children}</div>
    </div>
  );
}
