// Site-wide 404 (any unknown path, /dashboard/* included): the same vignette + EmptyState as the offer 404,
// in the user's locale instead of Next's English default.
import { getTranslations } from "next-intl/server";
import { EmptyVignette } from "@/components/art/pages";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default async function NotFound() {
  const t = await getTranslations("common.system");
  return (
    <main className="zp-container flex min-h-[60vh] flex-1 flex-col items-center justify-center gap-6 pt-8 pb-12">
      <EmptyVignette label="404" icon="link" />
      <EmptyState
        className="zp-panel zp-center"
        code="404"
        title={t("notFoundTitle")}
        body={t("notFoundBody")}
        actions={
          <>
            <ButtonLink href="/" variant="primary" size="lg">{t("toHome")}</ButtonLink>
            <ButtonLink href="/my" variant="text">{t("toPasses")}</ButtonLink>
          </>
        }
      />
    </main>
  );
}
