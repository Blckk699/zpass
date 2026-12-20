import { getTranslations } from "next-intl/server";
import { getOrganizer } from "@/lib/session";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { NewFundraiserForm } from "./NewFundraiserForm";
import { PageHead } from "@/app/dashboard/_components/PageHead";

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
          <PageHead back={t("backToDashboard")} title={t("newTitle")} lead={t("newIntro")} />
        }
      />
    </main>
  );
}
