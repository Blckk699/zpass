import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ButtonLink } from "@/components/ui/Button";
import { getOrganizer } from "@/lib/session";
import { NewEventForm } from "./NewEventForm";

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
      <ButtonLink href="/dashboard" variant="text" size="sm">{t("new.back")}</ButtonLink>
      <header className="mt-4 flex max-w-[40rem] flex-col gap-3">
        <h1 className="text-display-md lg:text-display-lg">{t("new.title")}</h1>
        <p className="text-body-lg text-text-muted">{t("new.lead")}</p>
      </header>
      <NewEventForm />
    </main>
  );
}
