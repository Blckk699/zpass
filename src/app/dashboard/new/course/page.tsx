// /dashboard/new/course: create a course offer (page, file or link) for the logged-in organizer.
import { getTranslations } from "next-intl/server";
import { getOrganizer } from "@/lib/session";
import { getKztPerZec } from "@/lib/rates";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { MAX_FILE_BYTES } from "@/app/course/_lib/content";
import { NewCourseForm } from "./NewCourseForm";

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
          <header className="flex flex-col gap-3">
            <ButtonLink href="/dashboard" variant="text" className="self-start text-text-muted">{t("new.toDashboard")}</ButtonLink>
            <h1 className="text-display-md">{t("new.title")}</h1>
            <p className="text-body-lg text-text-muted">{t("new.subtitle")}</p>
          </header>
        }
      />
    </main>
  );
}
