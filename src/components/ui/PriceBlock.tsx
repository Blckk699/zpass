// PriceBlock (v4): the ZEC amount leads (mono), the tenge price sits under it (Golos, never mono). Buyers pay in ZEC,
// so that is the figure they need; tenge is what the organizer set. Without a rate the tenge price stands alone. BuyBar = the sticky phone bar (price + one button).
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
  /** ZEC equivalent without "≈" and unit, e.g. "0.0158". The exact amount is quoted on the payment screen. */
  zec?: string | null;
  /** bar = 24/30 (buy bar); lg = 44/48 (desktop right column). */
  size?: "bar" | "lg";
  className?: string;
}) {
  return (
    <div className={cx("zp-price", size === "lg" && "zp-price--lg", className)}>
      {zec ? (
        <>
          <span className="zp-price__zec"><i>≈</i> {zec} <small>ZEC</small></span>
          <span className="zp-price__kzt">{kzt}</span>
        </>
      ) : (
        <span className="zp-price__zec zp-price__zec--kzt">{kzt}</span>
      )}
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
