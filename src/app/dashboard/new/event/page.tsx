import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getOrganizer } from "@/lib/session";
import { NewEventForm } from "./NewEventForm";
import { PageHead } from "@/app/dashboard/_components/PageHead";

export async function generateMetadata() {
  const t = await getTranslations("event");
  return { title: t("new.title") };
}

export default async function NewEventPage() {
  const org = await getOrganizer();
  if (!org) redirect("/dashboard");
  const t = await getTranslations("event");
  return (
    <main>
      <PageHead back={t("new.back")} title={t("new.title")} lead={t("new.lead")} />
      <NewEventForm />
    </main>
  );
}
