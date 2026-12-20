// /account (#37): optional account that keeps passes across browsers and devices, end-to-end encrypted.
// Everything secret happens in the browser (AccountScreen); this page only frames it.
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AccountScreen } from "./_components/AccountScreen";

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function AccountPage() {
  const t = await getTranslations("account");
  return (
    <main className="zp-narrow flex flex-col gap-8 pt-6 pb-16 lg:pt-12">
      <header className="flex flex-col gap-3">
        <span className="zp-tag self-start">{t("label")}</span>
        <h1 className="text-display-md lg:text-display-lg text-balance">{t("title")}</h1>
        <p className="text-body-lg text-text-muted">{t("intro")}</p>
      </header>
      <AccountScreen />
    </main>
  );
}
