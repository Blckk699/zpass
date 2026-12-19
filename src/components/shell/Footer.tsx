import Link from "next/link";
import { getTranslations } from "next-intl/server";

export async function Footer() {
  const t = await getTranslations("shell");
  return (
    <footer className="border-t border-border mt-16">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-muted">
        <span>{t("footerNote")}</span>
        <span className="flex items-center gap-4">
          <Link href="/dashboard" className="underline underline-offset-4 hover:text-foreground sm:hidden">
            {t("organizers")}
          </Link>
          <a href="https://github.com/Blckk699/zpass" target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-foreground">
          GitHub
          </a>
        </span>
      </div>
    </footer>
  );
}
