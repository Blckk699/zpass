import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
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
    <main className="max-w-xl">
      <Link href="/dashboard" className="text-sm text-muted underline underline-offset-4">← {t("new.back")}</Link>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">{t("new.title")}</h1>
      <p className="mt-2 text-muted">{t("new.lead")}</p>
      <NewEventForm />
    </main>
  );
}
