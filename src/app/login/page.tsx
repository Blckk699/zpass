// /login — organizer sign-in (ticket #10): "Sign in with Zcash" (zcash.me OIDC, when configured) or
// "Create organizer without account" (private login link, shown once).
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getOrganizer } from "@/lib/session";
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
    <main className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      <h1 className="text-3xl font-semibold tracking-tight">{t("loginTitle")}</h1>
      <p className="mt-2 text-muted">{t("loginIntro")}</p>

      {org && (
        <p className="mt-4 card p-4 text-sm">
          {t("alreadySignedIn", { name: org.profileName })}{" "}
          <Link href="/dashboard" className="text-accent-strong underline underline-offset-4">{t("toDashboard")}</Link>
        </p>
      )}
      {err && <p role="alert" className="mt-4 rounded-xl border border-red-300 p-4 text-sm text-red-700 dark:text-red-400">{t(`error.${err}`)}</p>}

      <section className="mt-8 card p-5" aria-labelledby="zcashme">
        <h2 id="zcashme" className="text-lg font-semibold">{t("zcashmeTitle")}</h2>
        <p className="mt-1 text-sm text-muted">{t("zcashmeBody")}</p>
        {oidcEnabled ? (
          <a href="/api/auth/zcashme/start" className="btn-primary mt-4">{t("zcashmeButton")}</a>
        ) : (
          <>
            <button type="button" className="btn-primary mt-4" disabled>{t("zcashmeButton")}</button>
            <p className="mt-2 text-xs text-muted">{t("zcashmeUnavailable")}</p>
          </>
        )}
      </section>

      <section className="mt-6 card p-5" aria-labelledby="noaccount">
        <h2 id="noaccount" className="text-lg font-semibold">{t("createTitle")}</h2>
        <p className="mt-1 text-sm text-muted">{t("createBody")}</p>
        <CreateOrganizer />
      </section>
    </main>
  );
}
