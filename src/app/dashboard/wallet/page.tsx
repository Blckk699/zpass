// /dashboard/wallet — register the organizer's UFVK (watch-only) and the strict address binding (ticket #10).
// The UFVK is never rendered back after it is saved.
import Link from "next/link";
import { eq } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { getDb, schema } from "@/db";
import { getOrganizer } from "@/lib/session";
import { Zecd } from "@/lib/zecd";
import { organizerView } from "@/app/api/organizer/organizer";
import { WalletForm, BindingForm } from "./WalletForms";

export const dynamic = "force-dynamic";

export default async function WalletPage() {
  const t = await getTranslations("onboarding");
  const org = await getOrganizer();
  if (!org) {
    return (
      <main className="max-w-xl">
        <h1 className="text-3xl font-semibold tracking-tight">{t("walletTitle")}</h1>
        <p className="mt-3 text-muted">{t("signInFirst")}</p>
        <Link href="/login" className="btn-primary mt-4">{t("toLogin")}</Link>
      </main>
    );
  }
  const view = organizerView(org);
  const tip = await new Zecd().blockCount().catch(() => null);
  const sync = view.hasWallet
    ? getDb().select().from(schema.syncState).where(eq(schema.syncState.organizerId, org.id)).get()
    : undefined;
  const locale = await getLocale();
  const fmt = new Intl.DateTimeFormat(locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB", { timeStyle: "medium" });
  const zcashmeIsMainnet = Boolean(org.zcashmeSub && /^u1/i.test(org.zcashmeSub));

  return (
    <main className="max-w-2xl">
      <Link href="/dashboard" className="text-sm text-accent-strong underline underline-offset-4">{t("back")}</Link>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">{t("walletTitle")}</h1>
      <p className="mt-2 text-muted">{t("walletIntro")}</p>

      {!view.hasWallet ? (
        <WalletForm defaultBirthday={tip !== null ? tip - 1000 : null} tip={tip} zcashmeIsMainnet={zcashmeIsMainnet} />
      ) : (
        <>
          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="card p-4">
              <dt className="text-xs text-muted">{t("walletStatus")}</dt>
              <dd className="mt-1 font-medium">{t("walletRegistered")}</dd>
              <dd className="mt-1 text-xs text-muted">{t("birthdayValue", { height: view.birthday ?? 0 })}</dd>
            </div>
            <div className="card p-4">
              <dt className="text-xs text-muted">{t("syncStatus")}</dt>
              <dd className="mt-1 font-medium">
                {!sync ? t("syncPending") : sync.lastError ? t("syncError") : t("syncOk", { time: fmt.format(new Date(sync.lastSyncAt)) })}
              </dd>
              {tip !== null && <dd className="mt-1 text-xs text-muted">{t("tip", { height: tip })}</dd>}
            </div>
          </dl>
          <section className="mt-6 card p-5" aria-labelledby="binding">
            <h2 id="binding" className="text-lg font-semibold">{t("bindingTitle")}</h2>
            <p className={`mt-1 font-medium ${view.addressVerified ? "text-accent-strong" : "text-red-700 dark:text-red-400"}`}>
              {view.addressVerified ? t("bindingVerified") : t("bindingNotVerified")}
            </p>
            <p className="mt-1 text-sm text-muted">{t("bindingBody")}</p>
            {zcashmeIsMainnet && <p className="mt-2 text-sm text-muted">{t("zcashmeMainnet")}</p>}
            <BindingForm />
          </section>
          <p className="mt-6 text-xs text-muted">{t("ufvkHidden")}</p>
        </>
      )}
      <form action="/api/auth/logout" method="post" className="mt-10">
        <button type="submit" className="btn-secondary">{t("logout")}</button>
      </form>
    </main>
  );
}
