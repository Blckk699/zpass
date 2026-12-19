// README "Icons": ten stroke icons (24 grid, drawn at 20 px, 16 small, 96 on door results), currentColor, no fill.
// Never inside buttons, status words, headings, meta rows or notes; never instead of a label.
import type { SVGProps } from "react";
import { cx } from "./cx";

export type IconName =
  | "check" | "x" | "chevron-right" | "chevron-down" | "arrow" | "back" | "external" | "copy" | "share" | "download";

const PATHS: Record<IconName, string> = {
  check: "M5 12.5l4.5 4.5L19 7.5",
  x: "M6 6l12 12M18 6L6 18",
  "chevron-right": "M9.5 6l6 6-6 6",
  "chevron-down": "M6 9.5l6 6 6-6",
  arrow: "M4.5 12h15M13.5 6l6 6-6 6",
  back: "M19.5 12h-15M10.5 6l-6 6 6 6",
  external: "M14 4.5h5.5V10M19.5 4.5L11 13M17 13.5v5a1 1 0 01-1 1H5.5a1 1 0 01-1-1V8a1 1 0 011-1h5",
  copy: "M9 9h10.5v10.5H9zM15 9V4.5H4.5V15H9",
  share: "M12 3.5v11M7.5 8L12 3.5 16.5 8M5 12.5v6a1.5 1.5 0 001.5 1.5h11a1.5 1.5 0 001.5-1.5v-6",
  download: "M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14",
};

export function Icon({
  name,
  size = "md",
  label,
  className,
  ...rest
}: { name: IconName; size?: "sm" | "md" | "signal"; label?: string } & Omit<SVGProps<SVGSVGElement>, "children">) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cx("zp-ico", size === "sm" && "zp-ico--sm", size === "signal" && "zp-ico--signal", className)}
      aria-hidden={label ? undefined : true}
      role={label ? "img" : undefined}
      aria-label={label}
      focusable="false"
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
