// README "Header" → Footer: one line of t-body-sm muted: Testnet only · For organizers · Who sees what · GitHub.
import Link from "next/link";
import { getTranslations } from "next-intl/server";

export async function Footer() {
  const t = await getTranslations("shell");
  return (
    <footer className="zp-container mt-auto flex flex-wrap gap-x-6 gap-y-2 pt-12 pb-8 t-body-sm text-text-muted lg:pb-12">
      <span>{t("footerNote")}</span>
      <Link href="/dashboard" className="hover:text-text">{t("organizers")}</Link>
      <Link href="/#who" className="hover:text-text">{t("whoTitle")}</Link>
      <a href="https://github.com/Blckk699/zpass" target="_blank" rel="noreferrer" className="hover:text-text">GitHub</a>
    </footer>
  );
}
