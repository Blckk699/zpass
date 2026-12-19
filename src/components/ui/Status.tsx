// README "Status": a 6 px dot and a word in the status colour. Replaces every badge and pill.
import type { ReactNode } from "react";
import { cx } from "./cx";

export type StatusKind =
  | "awaiting" // muted: waiting for payment, locked
  | "seen" // ink, pulsing dot: confirming
  | "paid" // success
  | "underpaid" // warning
  | "expired" // muted
  | "verified" // success: "Address verified", published, open
  | "warning" // warning: not verified, no description
  | "danger" // danger: sold out, denied
  | "testnet"; // a plain muted word in mono, no dot (network label)

const CLASS: Record<Exclude<StatusKind, "testnet">, string> = {
  awaiting: "zp-st zp-st--wait",
  seen: "zp-st zp-st--live",
  paid: "zp-st zp-st--paid",
  underpaid: "zp-st zp-st--warn",
  expired: "zp-st zp-st--wait",
  verified: "zp-st zp-st--paid",
  warning: "zp-st zp-st--warn",
  danger: "zp-st zp-st--deny",
};

export function Status({ kind, children, className }: { kind: StatusKind; children: ReactNode; className?: string }) {
  if (kind === "testnet") return <span className={cx("zp-net", className)}>{children}</span>;
  return <span className={cx(CLASS[kind], className)}>{children}</span>;
}

/** The offer type ("Event", "Course", "Fundraiser") or any plain muted label: data, not a status, so no dot. */
export function Kind({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("zp-kind", className)}>{children}</span>;
}
