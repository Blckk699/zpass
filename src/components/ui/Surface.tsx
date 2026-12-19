// README "Surface": the one tonal block (pass, buyer preview, file drop area); `well` is the code sample variant.
// At most one or two per screen, never nested, never a grid of equal cards, never around a section.
import type { ReactNode } from "react";
import { cx } from "./cx";

export function Surface({
  variant = "block",
  as: As = "div",
  className,
  children,
  ...rest
}: {
  variant?: "block" | "well";
  as?: "div" | "section" | "article" | "aside" | "pre";
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
  "aria-labelledby"?: string;
}) {
  return (
    <As className={cx(variant === "well" ? "zp-well" : "zp-surface", className)} {...rest}>
      {children}
    </As>
  );
}
