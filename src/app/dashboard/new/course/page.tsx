// /dashboard/new/course: create a course offer (page, file or link) for the logged-in organizer.
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getOrganizer } from "@/lib/session";
import { MAX_FILE_BYTES } from "@/app/course/_lib/content";
import { NewCourseForm } from "./NewCourseForm";

export default async function NewCoursePage() {
  const t = await getTranslations("course");
  const org = await getOrganizer();
  if (!org) {
    return (
      <main className="max-w-xl">
        <h1 className="text-3xl font-semibold tracking-tight">{t("new.title")}</h1>
        <p className="mt-3 text-muted">{t("new.loggedOut")}</p>
        <Link href="/dashboard" className="btn-secondary mt-4">{t("new.toDashboard")}</Link>
      </main>
    );
  }
  return (
    <main className="max-w-2xl">
      <Link href="/dashboard" className="text-sm text-accent-strong underline underline-offset-4">← {t("new.toDashboard")}</Link>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">{t("new.title")}</h1>
      <p className="mt-1 text-muted">{t("new.subtitle")}</p>
      <NewCourseForm maxFileMb={MAX_FILE_BYTES / 1024 / 1024} />
    </main>
  );
}
