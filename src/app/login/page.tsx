// /login — organizer sign-in (ticket #10, design v3): two panels beside the gold organizer block. While zcash.me
// sign-in is not configured, "Create an organizer" leads and the sign-in panel follows, so the page never opens
// with a disabled button. "Sign in with Zcash"
// (zcash.me OIDC, when configured; otherwise shown disabled with the reason) or the no-account path: a private
// sign-in link, shown once.
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getOrganizer } from "@/lib/session";
import { Button, ButtonLink, Note } from "@/components/ui";
import { OrganizerPitch } from "@/components/shell/OrganizerPitch";
import { CreateOrganizer } from "./CreateOrganizer";

export const dynamic = "force-dynamic";

const ERRORS = ["oidc_disabled", "oidc_unavailable", "oidc_expired", "oidc_failed"] as const;

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = await getTranslations("onboarding");
  const sp = await searchParams;
  const err = typeof sp.error === "string" && (ERRORS as readonly string[]).includes(sp.error) ? sp.error : null;
  const oidcEnabled = Boolean(process.env.ZCASHME_CLIENT_ID?.trim());
  const org = await getOrganizer();

  const H1 = "text-display-md lg:text-display-lg";
  const signIn = (
    <section className="zp-panel !gap-4" aria-labelledby="login-h">
      {oidcEnabled ? (
        <h1 id="login-h" className={H1}>{t("loginTitle")}</h1>
      ) : (
        <h2 id="login-h" className="text-title-lg">{t("signInTitle")}</h2>
      )}
      <p className={oidcEnabled ? "text-body-lg text-text-muted" : "text-text-muted"}>{t("loginIntro")}</p>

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
          <Button size="lg" disabled aria-describedby="zcashme-off" className="max-sm:w-full">
            {t("zcashmeButton")}
          </Button>
        )}
        {oidcEnabled ? <Note>{t("zcashmeOpens")}</Note> : <Note id="zcashme-off">{t("zcashmeUnavailable")}</Note>}
      </div>
      <Note>{t("buyerNote")}</Note>
    </section>
  );
  const create = (
    <section id="create" className="zp-panel !gap-4 scroll-mt-6" aria-labelledby="noaccount">
      {oidcEnabled ? (
        <h2 id="noaccount" className="text-title-lg">{t("createTitle")}</h2>
      ) : (
        <h1 id="noaccount" className={H1}>{t("createLeadTitle")}</h1>
      )}
      <p className={oidcEnabled ? "text-text-muted" : "text-body-lg text-text-muted"}>{oidcEnabled ? t("createBody") : t("createLeadBody")}</p>
      <CreateOrganizer />
    </section>
  );

  return (
    <main className="zp-container pt-6 pb-8 lg:pt-12">
      <div className="zp-split">
        <div className="flex flex-col gap-4 lg:gap-6">
          {!oidcEnabled && create}
          {signIn}
          {oidcEnabled && create}
        </div>
        <OrganizerPitch />
      </div>
    </main>
  );
}
