// Header (v3): Ticket Z mark + wordmark, `testnet` chip (from sm), My passes, a tonal "For organizers" button
// (short label "Sell" on phones, so organizers can reach the dashboard there too), language.
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Logo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";

export async function Header() {
  const t = await getTranslations("shell");
  const locale = await getLocale();
  return (
    <header className="zp-container flex h-16 shrink-0 items-center gap-3 lg:h-20">
      <Logo />
      <span className="zp-net max-[420px]:hidden">testnet</span>
      <nav aria-label={t("navLabel")} className="ml-auto flex min-w-0 items-center gap-3 t-label md:gap-6">
        <Link href="/my" className="whitespace-nowrap py-3.5 hover:text-text-muted">
          <span className="md:hidden">{t("passesShort")}</span>
          <span className="hidden md:inline">{t("myPasses")}</span>
        </Link>
        <Link href="/dashboard" className="zp-btn zp-btn--sm whitespace-nowrap" aria-label={t("organizers")}>
          <span className="md:hidden">{t("organizersShort")}</span>
          <span className="hidden md:inline">{t("organizers")}</span>
        </Link>
        <LanguageSwitcher current={locale} label={t("language")} />
      </nav>
    </header>
  );
}
