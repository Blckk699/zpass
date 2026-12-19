import Link from "next/link";
import { redirect } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { getDb, schema } from "@/db";
import { getOrganizer } from "@/lib/session";

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const sp = await searchParams;
  const k = typeof sp.k === "string" ? sp.k : Array.isArray(sp.k) ? sp.k[0] : undefined;
  if (k) redirect(`/api/session?k=${encodeURIComponent(k)}`);

  const t = await getTranslations("dashboard");
  const org = await getOrganizer();

  if (!org) {
    return (
      <main className="max-w-xl">
        <h1 className="text-3xl font-semibold tracking-tight">{t("loggedOutTitle")}</h1>
        <p className="mt-3 text-muted">{t("loggedOutBody")}</p>
        <p className="mt-4 rounded-xl border border-border bg-surface p-4 text-sm text-muted">
          <code className="font-mono text-foreground">/dashboard?k=&lt;token&gt;</code>
        </p>
        <Link href="/login" className="btn-primary mt-6 inline-flex">{t("loginCta")}</Link>
      </main>
    );
  }

  const db = getDb();
  const offers = db.select().from(schema.offers).where(eq(schema.offers.organizerId, org.id)).orderBy(schema.offers.createdAt).all();
  const counts = db
    .select({ offerId: schema.orders.offerId, n: sql<number>`count(*)` })
    .from(schema.orders)
    .innerJoin(schema.offers, eq(schema.offers.id, schema.orders.offerId))
    .where(and(eq(schema.offers.organizerId, org.id), eq(schema.orders.status, "paid")))
    .groupBy(schema.orders.offerId)
    .all();
  const paid = new Map(counts.map((c) => [c.offerId, c.n]));

  const creates = ["event", "course", "fundraiser"] as const;

  return (
    <main>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">{org.profileName}</h1>
        {org.addressVerified && (
          <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium">{t("verified")}</span>
        )}
      </div>
      <p className="mt-1 text-muted">{t("welcome")}</p>

      <section className="mt-8" aria-labelledby="create">
        <h2 id="create" className="text-sm font-semibold uppercase tracking-wide text-muted">{t("createTitle")}</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          {creates.map((c) => (
            <Link key={c} href={`/dashboard/new/${c}`} className="btn-primary">+ {t(`create.${c}`)}</Link>
          ))}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="offers">
        <h2 id="offers" className="text-sm font-semibold uppercase tracking-wide text-muted">{t("offersTitle")}</h2>
        {offers.length === 0 ? (
          <p className="mt-3 text-muted">{t("noOffers")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-border card">
            {offers.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{o.title}</p>
                  <Link href={`/o/${o.slug}`} className="text-sm text-accent-strong underline underline-offset-4">/o/{o.slug}</Link>
                  {o.type === "event" && (
                    <Link href={`/dashboard/new/event/${o.id}`} className="ml-3 text-sm text-muted underline underline-offset-4">
                      {t("checkerLink")}
                    </Link>
                  )}
                </div>
                <span className="rounded-full bg-border/60 px-2.5 py-0.5 text-xs font-medium">{t(`types.${o.type}`)}</span>
                <span className="text-sm text-muted tabular-nums">{t("paidOrders", { count: paid.get(o.id) ?? 0 })}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10 flex flex-wrap gap-3" aria-label={t("toolsTitle")}>
        <Link href="/dashboard/spends" className="btn-secondary">{t("spends")}</Link>
        <Link href="/dashboard/wallet" className="btn-secondary">{t("wallet")}</Link>
      </section>
    </main>
  );
}
