import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getOrganizer } from "@/lib/session";
import { NewFundraiserForm } from "./NewFundraiserForm";

export async function generateMetadata() {
  const t = await getTranslations("fundraiser");
  return { title: t("newTitle") };
}

export default async function NewFundraiserPage() {
  const t = await getTranslations("fundraiser");
  const org = await getOrganizer();
  return (
    <main className="max-w-xl">
      <Link href="/dashboard" className="text-sm text-accent-strong underline underline-offset-4">← {t("backToDashboard")}</Link>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">{t("newTitle")}</h1>
      {org ? (
        <>
          <p className="mt-2 text-muted">{t("newIntro")}</p>
          <div className="mt-6"><NewFundraiserForm /></div>
        </>
      ) : (
        <p className="mt-3 text-muted">{t("loggedOut")}</p>
      )}
    </main>
  );
}
