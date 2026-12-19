// README "Note": a sentence under the thing it explains, not a box. `alert` = one warning sentence per screen at most.
import type { ReactNode } from "react";
import { cx } from "./cx";

export function Note({
  tone = "note",
  children,
  className,
  as: As = "p",
  id,
}: {
  tone?: "note" | "alert";
  children: ReactNode;
  className?: string;
  as?: "p" | "div";
  id?: string;
}) {
  return (
    <As id={id} className={cx(tone === "alert" ? "zp-alert" : "zp-note", className)} role={tone === "alert" ? "alert" : undefined}>
      {children}
    </As>
  );
}
