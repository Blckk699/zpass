// Logo: the gold ticket mark and the word "ZPass" in the display face. Live text.
import Link from "next/link";
import { LogoMark } from "@/components/art";
import { cx } from "./cx";

export function Logo({ href = "/", size = "md", className }: { href?: string | null; size?: "md" | "lg"; className?: string }) {
  const cls = cx("zp-logo", size === "lg" && "zp-logo--lg", className);
  const inner = (
    <>
      <LogoMark className="zp-logo__mark" />
      ZPass
    </>
  );
  return href ? <Link href={href} className={cls}>{inner}</Link> : <span className={cls}>{inner}</span>;
}
