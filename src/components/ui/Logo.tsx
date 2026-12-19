// README "Logo": the word "ZPass" in Golos Text 600, -0.03em. No symbol. Live text.
import Link from "next/link";
import { cx } from "./cx";

export function Logo({ href = "/", size = "md", className }: { href?: string | null; size?: "md" | "lg"; className?: string }) {
  const cls = cx("zp-logo", size === "lg" && "zp-logo--lg", className);
  return href ? <Link href={href} className={cls}>ZPass</Link> : <span className={cls}>ZPass</span>;
}
