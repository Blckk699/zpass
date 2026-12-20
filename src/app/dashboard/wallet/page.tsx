// /dashboard/wallet — register the organizer's UFVK (watch-only) and the strict address binding (ticket #10).
// Design v2 ("Org-Wallet", "Org-Wallet-States"): a short sequence (key → sync → address) as three plain segments,
// label-and-underline fields, the "what this key shows" note at the side, results as coloured headings via Status.
// The UFVK is never rendered back after it is saved.
import { eq, sql } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { getDb, schema } from "@/db";
import { getOrganizer } from "@/lib/session";
import { Zecd } from "@/lib/zecd";
import { organizerView } from "@/app/api/organizer/organizer";
import { Button, ButtonLink, Facts, Note, Status } from "@/components/ui";
import { WalletForm, BindingForm } from "./WalletForms";
import { PageHead } from "@/app/dashboard/_components/PageHead";
import { LoginLink } from "./LoginLink";

export const dynamic = "force-dynamic";

// A Status set at heading size: the state is the news of the block, so the heading carries the colour.
const HEAD = "whitespace-normal text-title-md lg:text-title-lg";

type Step = "is-done" | "is-current" | "is-paid" | "is-warn" | "";

export default async function WalletPage() {
  const t = await getTranslations("onboarding");
  const org = await getOrganizer();
  if (!org) {
    return (
      <main className="zp-panel zp-center !gap-4">
        <h1 className="text-display-md">{t("walletTitleDone")}</h1>
        <p className="text-text-muted">{t("signInFirst")}</p>
        <div>
          <ButtonLink href="/login" variant="primary" size="lg">{t("toLogin")}</ButtonLink>
        </div>
      </main>
    );
  }
  const view = organizerView(org);
  const tip = await new Zecd().blockCount().catch(() => null);
  const db = getDb();
  const sync = view.hasWallet ? db.select().from(schema.syncState).where(eq(schema.syncState.organizerId, org.id)).get() : undefined;
  const offerCount = view.hasWallet
    ? db.select({ n: sql<number>`count(*)` }).from(schema.offers).where(eq(schema.offers.organizerId, org.id)).get()?.n ?? 0
    : 0;
  const locale = await getLocale();
  const fmt = new Intl.DateTimeFormat(locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB", { timeStyle: "medium" });
  const zcashmeIsMainnet = Boolean(org.zcashmeSub && /^u1/i.test(org.zcashmeSub));

  const synced = Boolean(sync && !sync.lastError);
  const steps: Array<[string, Step]> = [
    [t("steps.key"), view.hasWallet ? "is-done" : "is-current"],
    [t("steps.sync"), !view.hasWallet ? "" : sync?.lastError ? "is-warn" : synced ? "is-done" : "is-current"],
    [t("steps.address"), view.addressVerified ? "is-paid" : synced ? "is-current" : ""],
  ];

  return (
    <main className="zp-cols">
      <div className="flex flex-col gap-10 lg:col-span-7">
        <PageHead back={t("back")} title={view.hasWallet ? t("walletTitleDone") : t("walletTitle")} lead={t("walletIntro")} />

        <ol className="zp-steps zp-steps--plain">
          {steps.map(([label, cls]) => (
            <li key={label} className={cls || undefined} aria-current={cls === "is-current" ? "step" : undefined}>{label}</li>
          ))}
        </ol>

        {!view.hasWallet ? (
          <WalletForm defaultBirthday={tip !== null ? tip - 1000 : null} tip={tip} zcashmeIsMainnet={zcashmeIsMainnet} />
        ) : (
          <>
            <section className="flex flex-col gap-3" aria-labelledby="sync-h">
              <h2 id="sync-h">
                {!sync ? (
                  <Status kind="seen" className={HEAD}>{t("syncing")}</Status>
                ) : sync.lastError ? (
                  <Status kind="warning" className={HEAD}>{t("syncErrorTitle")}</Status>
                ) : (
                  <Status kind="verified" className={HEAD}>{t("synced")}</Status>
                )}
              </h2>
              {!sync && <p className="text-text-muted">{t("syncPending")}</p>}
              {sync?.lastError && <p className="text-text-muted">{t("syncError")}</p>}
              <Facts
                items={[
                  { key: "w", label: t("walletStatus"), value: t("walletRegistered") },
                  {
                    key: "s",
                    label: t("syncStatus"),
                    value: [sync && !sync.lastError ? t("syncOk", { time: fmt.format(new Date(sync.lastSyncAt)) }) : null, tip !== null ? t("tip", { height: tip }) : null]
                      .filter(Boolean)
                      .join(" · ") || "—",
                  },
                  { key: "h", label: t("birthdayLabel"), value: <span className="font-mono">{view.birthday ?? 0}</span> },
                ]}
              />
            </section>

            <section className="flex flex-col gap-3" aria-labelledby="binding-h">
              <h2 id="binding-h">
                <Status kind={view.addressVerified ? "verified" : "warning"} className={HEAD}>
                  {view.addressVerified ? t("bindingVerified") : t("bindingNotVerified")}
                </Status>
              </h2>
              <p className="text-text-muted">{view.addressVerified ? t("bindingVerifiedBody") : t("bindingNotVerifiedBody")}</p>
              {zcashmeIsMainnet && <Note>{t("zcashmeMainnet")}</Note>}
              <BindingForm />
              <Note>{t("bindingBody")}</Note>
            </section>

            {offerCount === 0 && (
              <div>
                <ButtonLink href="/dashboard" variant="primary" size="lg" className="max-sm:w-full">{t("createFirst")}</ButtonLink>
              </div>
            )}
          </>
        )}

      </div>

      <aside className="zp-panel zp-panel--side !gap-3 lg:col-span-4 lg:col-start-9 lg:mt-28" aria-labelledby="key-h">
        <h2 id="key-h" className="text-title-sm">{t("keyTitle")}</h2>
        <p>{t("keySees")}</p>
        <p>{t("keyCannotSpend")}</p>
        <p>{t("keyHidden")}</p>
        <Note>{t("keyAdvice")}</Note>
      </aside>

      {!org.zcashmeSub && (
        <section className="flex flex-col gap-3 lg:col-span-8" aria-labelledby="link-h">
          <h2 id="link-h" className="text-title-md">{t("rotate.title")}</h2>
          <LoginLink />
        </section>
      )}

      <form action="/api/auth/logout" method="post" className="lg:col-span-12">
        <Button type="submit" variant="text">{t("logout")}</Button>
      </form>
    </main>
  );
}
