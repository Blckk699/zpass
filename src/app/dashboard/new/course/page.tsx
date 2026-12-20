// /dashboard/new/course: create a course offer (page, file or link) for the logged-in organizer.
import { getTranslations } from "next-intl/server";
import { getOrganizer } from "@/lib/session";
import { getKztPerZec } from "@/lib/rates";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { MAX_FILE_BYTES } from "@/app/course/_lib/content";
import { NewCourseForm } from "./NewCourseForm";
import { PageHead } from "@/app/dashboard/_components/PageHead";

export default async function NewCoursePage() {
  const t = await getTranslations("course");
  const org = await getOrganizer();
  if (!org) {
    return (
      <main className="zp-panel zp-center">
        <EmptyState
          title={t("new.title")}
          body={t("new.loggedOut")}
          actions={<ButtonLink href="/dashboard" variant="primary" size="lg">{t("new.toDashboard")}</ButtonLink>}
        />
      </main>
    );
  }
  const rate = await getKztPerZec().catch(() => null);
  return (
    <main>
      <NewCourseForm
        maxFileMb={MAX_FILE_BYTES / 1024 / 1024}
        kztPerZec={rate}
        header={
          <PageHead back={t("new.toDashboard")} title={t("new.title")} lead={t("new.subtitle")} />
        }
      />
    </main>
  );
}
