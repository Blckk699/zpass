// Footer (v3): the mark, then one hairline row: Testnet only · For organizers · Who sees what · GitHub.
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/ui/Logo";

export async function Footer() {
  const t = await getTranslations("shell");
  return (
    <footer className="zp-foot zp-container">
      <div className="zp-foot__in">
        <Logo href={null} className="mr-auto" />
        <span>{t("footerNote")}</span>
        <Link href="/dashboard" className="inline-flex min-h-11 items-center">{t("organizers")}</Link>
        <Link href="/#who" className="inline-flex min-h-11 items-center">{t("whoTitle")}</Link>
        <a href="https://github.com/Blckk699/zpass" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center">GitHub</a>
      </div>
    </footer>
  );
}
