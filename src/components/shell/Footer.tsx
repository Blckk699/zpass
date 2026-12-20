// Footer (v3): the mark with "Testnet only" beside it, then the links. On phones: brand row, then one row of links.
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/ui/Logo";

export async function Footer() {
  const t = await getTranslations("shell");
  const tl = await getTranslations("legal.footer");
  return (
    <footer className="zp-foot zp-container">
      <div className="zp-foot__in">
        <div className="zp-foot__brand">
          <Logo href={null} />
          <span>{t("footerNote")}</span>
        </div>
        <nav className="zp-foot__nav" aria-label={t("footerNavLabel")}>
          <Link href="/dashboard">{t("organizers")}</Link>
          <Link href="/privacy-model">{t("whoTitle")}</Link>
          <Link href="/privacy">{tl("privacy")}</Link>
          <Link href="/terms">{tl("terms")}</Link>
          <a href="https://github.com/Blckk699/zpass" target="_blank" rel="noreferrer">GitHub</a>
        </nav>
      </div>
    </footer>
  );
}
