// /login — organizer sign-in (ticket #10, design v2 "Org-Login"): left-aligned, no cards. "Sign in with Zcash"
// (zcash.me OIDC, when configured; otherwise shown disabled with the reason) or the no-account path: a private
// sign-in link, shown once.
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getOrganizer } from "@/lib/session";
import { Button, ButtonLink, Note } from "@/components/ui";
import { CreateOrganizer } from "./CreateOrganizer";

export const dynamic = "force-dynamic";

const ERRORS = ["oidc_disabled", "oidc_unavailable", "oidc_expired", "oidc_failed"] as const;

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = await getTranslations("onboarding");
  const sp = await searchParams;
  const err = typeof sp.error === "string" && (ERRORS as readonly string[]).includes(sp.error) ? sp.error : null;
  const oidcEnabled = Boolean(process.env.ZCASHME_CLIENT_ID?.trim());
  const org = await getOrganizer();

  return (
    <main className="zp-container pt-8 pb-16 lg:pt-16">
      <div className="zp-cols">
        <div className="flex flex-col gap-12 lg:col-span-7">
          <section className="flex flex-col gap-4" aria-labelledby="login-h">
            <h1 id="login-h" className="text-display-md lg:text-display-lg">{t("loginTitle")}</h1>
            <p className="text-body-lg text-text-muted">{t("loginIntro")}</p>

            {org && (
              <p className="text-body">
                {t("alreadySignedIn", { name: org.profileName })} <Link href="/dashboard">{t("toDashboard")}</Link>
              </p>
            )}
            {err && <Note tone="alert">{t(`error.${err}`)}</Note>}

            <div className="mt-2 flex flex-col items-start gap-2">
              {oidcEnabled ? (
                <ButtonLink href="/api/auth/zcashme/start" variant="primary" size="lg" className="max-sm:w-full">
                  {t("zcashmeButton")}
                </ButtonLink>
              ) : (
                <Button variant="primary" size="lg" disabled aria-describedby="zcashme-off" className="max-sm:w-full">
                  {t("zcashmeButton")}
                </Button>
              )}
              {oidcEnabled ? <Note>{t("zcashmeOpens")}</Note> : <Note id="zcashme-off">{t("zcashmeUnavailable")}</Note>}
            </div>
            <Note>{t("buyerNote")}</Note>
          </section>

          <section className="zp-sec" aria-labelledby="noaccount">
            <h2 id="noaccount">{t("createTitle")}</h2>
            <p className="text-text-muted">{t("createBody")}</p>
            <CreateOrganizer />
          </section>
        </div>
      </div>
    </main>
  );
}
