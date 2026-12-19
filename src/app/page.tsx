import { getTranslations } from "next-intl/server";

// Landing page: owned by ticket #5.
export default async function Home() {
  const t = await getTranslations("common");
  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-3xl font-semibold">{t("appName")}</h1>
      <p className="mt-2 text-neutral-600">{t("tagline")}</p>
    </main>
  );
}
