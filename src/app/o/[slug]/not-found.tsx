// README "EmptyState" (Screens: Sys-Offer-404): code, title, one sentence, one button, anchored to the bottom.
import { getTranslations } from "next-intl/server";
import { EmptyVignette } from "@/components/art/pages";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default async function NotFound() {
  const t = await getTranslations("offer");
  return (
    <main className="zp-container flex min-h-[60vh] flex-1 flex-col items-center justify-center gap-6 pt-8 pb-12">
      <EmptyVignette label="404" icon="ticket" />
      <EmptyState
        className="zp-panel zp-center"
        code="404"
        title={t("notFoundTitle")}
        body={t("notFoundBody")}
        actions={<ButtonLink href="/" variant="primary" size="lg">{t("backHome")}</ButtonLink>}
      />
    </main>
  );
}
