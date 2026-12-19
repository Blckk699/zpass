// README "PassNumber": 16 hex characters in four groups, three quiet and the last loud; optional gold "yours" mark.
// The only use of gold (`accent`) in the product. Read as text; the mark is decorative, the words carry the meaning.
import type { ReactNode } from "react";
import { cx } from "./cx";

/** "37661418 5395cd8c" / "37661418-5395cd8c" / "376614185395cd8c" → ["3766","1418","5395","cd8c"]. */
export function passGroups(value: string): string[] {
  const hex = value.toLowerCase().replace(/[^0-9a-f]/g, "");
  const groups = hex.match(/.{1,4}/g) ?? [];
  return groups.length ? groups : [value];
}

/** Plain formatted string, e.g. for aria text or copy: "3766 1418 5395 cd8c". */
export function formatPassNumber(value: string): string {
  return passGroups(value).join(" ");
}

export function PassNumber({
  value,
  size = "sm",
  own,
  ownLabel,
  className,
}: {
  /** The fingerprint from `fingerprint()` in src/lib/protocol.ts (any spacing). */
  value: string;
  /** sm = t-code 13/20 (rows, tables); lg = t-pass 22/28 (pass block, guest phone, /course); signal = 32/40 white (door). */
  size?: "sm" | "lg" | "signal";
  /** This browser holds the key: show the gold mark and `ownLabel` ("Your pass" / "Your donation") above the number. */
  own?: boolean;
  ownLabel?: ReactNode;
  className?: string;
}) {
  const groups = passGroups(value);
  const last = groups.length > 1 ? groups[groups.length - 1] : null;
  const head = last ? groups.slice(0, -1).join(" ") + " " : groups[0];
  const number = (
    <span className={cx("zp-fp", size === "lg" && "zp-fp--lg", size === "signal" && "zp-fp--signal", !own && className)}>
      {head}
      {last && <b>{last}</b>}
    </span>
  );
  if (!own) return number;
  return (
    <span className={cx("inline-flex flex-col gap-1", className)}>
      <YoursMark>{ownLabel}</YoursMark>
      {number}
    </span>
  );
}

/** The 8 px gold square followed by words in accent-text ("Your pass", "Your donation"). Never the mark alone. */
export function YoursMark({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cx("zp-yours", className)}>
      <span className="zp-own" aria-hidden />
      {children}
    </span>
  );
}
