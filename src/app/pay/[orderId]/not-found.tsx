// README "EmptyState" (Screens: Sys-Order-404): code, title, one sentence, one button, anchored to the bottom.
import { getTranslations } from "next-intl/server";
import { EmptyVignette } from "@/components/art/pages";
import { ButtonLink, EmptyState } from "@/components/ui";

export default async function OrderNotFound() {
  const t = await getTranslations("common.system");
  const tp = await getTranslations("pass.my");
  return (
    <main className="zp-narrow flex min-h-[60vh] flex-1 flex-col pt-8 pb-12">
      <EmptyVignette className="mb-4" label="404" />
      <EmptyState
        fill
        code="404"
        title={t("orderNotFoundTitle")}
        body={t("orderNotFoundBody")}
        actions={<ButtonLink href="/my" variant="primary" size="lg">{tp("title")}</ButtonLink>}
      />
    </main>
  );
}
