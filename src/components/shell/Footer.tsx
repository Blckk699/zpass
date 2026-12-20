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
          <a href="https://github.com/Blckk699/zpass" target="_blank" rel="noreferrer" className="gap-1.5">
            <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden>
              <path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 005.47 7.59c.4.07.55-.17.55-.38v-1.33c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.72 1.22 1.87.87 2.33.66.07-.52.28-.87.5-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 014 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0016 8c0-4.42-3.58-8-8-8z" />
            </svg>
            GitHub
          </a>
        </nav>
        <p className="zp-foot__made">{t("footerMade")}</p>
      </div>
    </footer>
  );
}
