import { getTranslations } from "next-intl/server";
import { getOrganizer } from "@/lib/session";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { NewFundraiserForm } from "./NewFundraiserForm";

export async function generateMetadata() {
  const t = await getTranslations("fundraiser");
  return { title: t("newTitle") };
}

export default async function NewFundraiserPage() {
  const t = await getTranslations("fundraiser");
  const org = await getOrganizer();
  if (!org) {
    return (
      <main className="zp-panel zp-center">
        <EmptyState
          title={t("newTitle")}
          body={t("loggedOut")}
          actions={<ButtonLink href="/dashboard" variant="primary" size="lg">{t("backToDashboard")}</ButtonLink>}
        />
      </main>
    );
  }
  return (
    <main>
      <NewFundraiserForm
        header={
          <header className="flex flex-col gap-3">
            <ButtonLink href="/dashboard" variant="text" className="self-start text-text-muted">{t("backToDashboard")}</ButtonLink>
            <h1 className="text-display-md">{t("newTitle")}</h1>
            <p className="text-body-lg text-text-muted">{t("newIntro")}</p>
          </header>
        }
      />
    </main>
  );
}
