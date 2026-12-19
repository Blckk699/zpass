import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "./LanguageSwitcher";

export async function Header() {
  const t = await getTranslations("shell");
  const locale = await getLocale();
  return (
    <header className="border-b border-border bg-surface/80 backdrop-blur sticky top-0 z-10">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-3 sm:px-4 h-14">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-lg">
          <span aria-hidden className="inline-block size-5 rounded-md bg-accent" />
          ZPass
        </Link>
        <nav aria-label={t("navLabel")} className="ml-auto flex min-w-0 items-center gap-0.5 sm:gap-1 text-xs sm:text-sm">
          <Link href="/my" className="whitespace-nowrap rounded-lg px-1.5 sm:px-3 py-2 text-muted hover:text-foreground hover:bg-border/60">
            {t("myPasses")}
          </Link>
          <Link href="/dashboard" className="hidden sm:inline-block whitespace-nowrap rounded-lg px-1.5 sm:px-3 py-2 text-muted hover:text-foreground hover:bg-border/60">
            {t("organizers")}
          </Link>
          <LanguageSwitcher current={locale} label={t("language")} />
        </nav>
      </div>
    </header>
  );
}
