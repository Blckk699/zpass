// README "Header": wordmark (live text), `testnet` muted, My passes, For organizers (desktop), language. No border, no icons.
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Logo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";

export async function Header() {
  const t = await getTranslations("shell");
  const locale = await getLocale();
  return (
    <header className="zp-container flex h-14 shrink-0 items-center gap-3 lg:h-[72px]">
      <Logo />
      <span className="zp-net">testnet</span>
      <nav aria-label={t("navLabel")} className="ml-auto flex min-w-0 items-center gap-5 t-label md:gap-6">
        <Link href="/my" className="whitespace-nowrap py-3.5 hover:text-text-muted">
          <span className="md:hidden">{t("passesShort")}</span>
          <span className="hidden md:inline">{t("myPasses")}</span>
        </Link>
        <Link href="/dashboard" className="hidden whitespace-nowrap py-3.5 hover:text-text-muted md:inline">
          {t("organizers")}
        </Link>
        <LanguageSwitcher current={locale} label={t("language")} />
      </nav>
    </header>
  );
}
