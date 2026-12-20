// /dashboard — organizer home (design v2, README "Dashboard"): status words under the name, three quiet figures,
// frameless tables with text-link actions, "+ create" as text actions. No cards, pills or tinted rows.
import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq, inArray, isNotNull, isNull, ne, or, sql } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { getDb, schema } from "@/db";
import { getOrganizer } from "@/lib/session";
import { fingerprint, zatToZec } from "@/lib/protocol";
import { membershipCounts } from "@/lib/membership";
import { OrganizerPitch } from "@/components/shell/OrganizerPitch";
import { EmptyVignette } from "@/components/art/pages";
import { ButtonLink, Kind, Note, PassNumber, Status, Table, type StatusKind } from "@/components/ui";

const ORDER_STATUS: Record<string, { kind: StatusKind; key: "awaiting" | "confirming" | "paid" | "underpaid" }> = {
  awaiting: { kind: "awaiting", key: "awaiting" },
  seen: { kind: "seen", key: "confirming" },
  paid: { kind: "paid", key: "paid" },
  underpaid: { kind: "underpaid", key: "underpaid" },
};

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const sp = await searchParams;
  const k = typeof sp.k === "string" ? sp.k : Array.isArray(sp.k) ? sp.k[0] : undefined;
  // Old links (/dashboard?k=…): move the token into the fragment and confirm on /login/link (#64).
  if (k) redirect(/^[0-9a-f]{64}$/.test(k) ? `/login/link#k=${k}` : "/login");

  const t = await getTranslations("dashboard");
  const tStream = await getTranslations("stream"); // #36: one link to /dashboard/streams
  const ts = await getTranslations("common.status");
  const tm = await getTranslations("membership");
  const tPay = await getTranslations("paywall.dash");
  const org = await getOrganizer();

  if (!org) {
    return (
      <main className="zp-split">
        <section className="zp-block gap-6 lg:min-h-[440px]" aria-labelledby="out-h">
          <h1 id="out-h" className="text-display-md lg:text-display-lg">{t("loggedOutTitle")}</h1>
          <p className="text-body-lg text-text-muted">{t("loggedOutBody")}</p>
          <ol className="flex flex-col gap-3 text-body-lg">
            {(["a", "b", "c"] as const).map((k, i) => (
              <li key={k} className="flex items-start gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[#17150F] text-[12px] font-semibold text-[#F4B728]" aria-hidden>{i + 1}</span>
                {t(`outSteps.${k}`)}
              </li>
            ))}
          </ol>
          <div className="mt-auto flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
            <ButtonLink href="/login#create" variant="primary" size="lg" className="max-sm:w-full">{t("createCta")}</ButtonLink>
            <ButtonLink href="/login" size="lg" className="max-sm:w-full">{t("signInCta")}</ButtonLink>
          </div>
          {/* Not a field: the shape of the private link as a caption, so nobody tries to type into it. */}
          <p className="text-body-sm text-text-muted">
            {t("loggedOutHave")} <code className="font-mono text-code whitespace-nowrap">/login/link#k=…</code>
          </p>
        </section>
        <OrganizerPitch />
      </main>
    );
  }

  const db = getDb();
  const offers = db.select().from(schema.offers).where(eq(schema.offers.organizerId, org.id)).orderBy(schema.offers.createdAt).all();
  const offerIds = offers.map((o) => o.id);
  const byId = new Map(offers.map((o) => [o.id, o]));

  const counts = offerIds.length
    ? db
        .select({ offerId: schema.orders.offerId, n: sql<number>`count(*)` })
        .from(schema.orders)
        .where(and(inArray(schema.orders.offerId, offerIds), eq(schema.orders.status, "paid")))
        .groupBy(schema.orders.offerId)
        .all()
    : [];
  const paid = new Map(counts.map((c) => [c.offerId, c.n]));
  const paidBy = { event: 0, course: 0, fundraiser: 0 };
  for (const [id, n] of paid) {
    const o = byId.get(id);
    if (o) paidBy[o.type] += n;
  }
  const paidTotal = paidBy.event + paidBy.course + paidBy.fundraiser;

  const received = offerIds.length
    ? db
        .select({ zat: sql<number>`coalesce(sum(${schema.orders.receivedZat}), 0)` })
        .from(schema.orders)
        .where(and(inArray(schema.orders.offerId, offerIds), ne(schema.orders.status, "awaiting")))
        .get()?.zat ?? 0
    : 0;
  const underpaid = offerIds.length
    ? db
        .select({ n: sql<number>`count(*)` })
        .from(schema.orders)
        .where(and(inArray(schema.orders.offerId, offerIds), eq(schema.orders.status, "underpaid")))
        .get()?.n ?? 0
    : 0;
  // Spends attached to a fundraiser are public; without a label they show as "No description".
  const blank =
    db
      .select({ n: sql<number>`count(*)` })
      .from(schema.spends)
      .where(
        and(
          eq(schema.spends.organizerId, org.id),
          isNotNull(schema.spends.offerId),
          or(isNull(schema.spends.label), eq(schema.spends.label, "")),
        ),
      )
      .get()?.n ?? 0;

  const recent = offerIds.length
    ? db
        .select()
        .from(schema.orders)
        .where(and(inArray(schema.orders.offerId, offerIds), ne(schema.orders.status, "awaiting")))
        .orderBy(desc(schema.orders.createdAt))
        .limit(10)
        .all()
    : [];

  const sync = db.select().from(schema.syncState).where(eq(schema.syncState.organizerId, org.id)).get();
  const attention = [
    underpaid > 0 ? t("underpaidN", { count: underpaid }) : null,
    blank > 0 ? t("blankN", { count: blank }) : null,
  ].filter(Boolean) as string[];

  const creates = ["event", "course", "fundraiser"] as const;
  // Memberships (#41): active / expired passes under the sales figure.
  const members = new Map(
    offers.filter((o) => o.validityDays).map((o) => [o.id, tm("dashboard.counts", membershipCounts(o.id, o.validityDays!, Date.now(), db))]),
  );

  return (
    <main className="flex flex-col gap-12">
      <header className="flex flex-col gap-3">
        <h1 className="text-display-md lg:text-display-lg">{org.profileName}</h1>
        <p className="flex flex-wrap gap-x-5 gap-y-1">
          {org.addressVerified && <Status kind="verified">{t("verified")}</Status>}
          {!sync ? (
            <Status kind="seen">{t("syncing")}</Status>
          ) : sync.lastError ? (
            <Status kind="warning">{t("syncError")}</Status>
          ) : (
            <Status kind="verified">{t("synced")}</Status>
          )}
          <Link href="/dashboard/wallet" className="text-label text-text-muted underline underline-offset-3">{t("wallet")}</Link>
        </p>
      </header>

      {attention.length > 0 && (
        <Note tone="alert">
          {attention.join(" · ")}.{" "}
          <Link href={blank > 0 && underpaid === 0 ? "/dashboard/spends" : "#orders"}>{t("review")}</Link>
        </Note>
      )}

      <dl className="zp-figs zp-figs--tiles">
        <div className="zp-fig zp-block--accent">
          <dt className="zp-fig__k">{t("figPaid")}</dt>
          <dd className="zp-fig__v">{paidTotal}</dd>
          <dd className="zp-fig__s">
            {t("figPaidSub", { tickets: paidBy.event, courses: paidBy.course, donations: paidBy.fundraiser })}
          </dd>
        </div>
        <div className="zp-fig">
          <dt className="zp-fig__k">{t("figReceived")}</dt>
          <dd className="zp-fig__v">{zatToZec(received)}</dd>
          <dd className="zp-fig__s">{t("figReceivedSub", { count: offers.length })}</dd>
        </div>
        <div className="zp-fig">
          <dt className="zp-fig__k">{t("figAttention")}</dt>
          <dd className={`zp-fig__v ${attention.length ? "text-warning" : ""}`}>{underpaid + blank}</dd>
          <dd className="zp-fig__s">{attention.length ? attention.join(" · ") : t("attentionNone")}</dd>
        </div>
      </dl>

      <section className="zp-sec" aria-labelledby="offers">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="offers" className="text-title-md lg:text-title-lg">{t("offersTitle")}</h2>
          {offers.length > 0 && <nav aria-label={t("createTitle")} className="flex flex-wrap gap-2">
            {creates.map((c) => (
              <Link key={c} href={`/dashboard/new/${c}`} className="zp-btn zp-btn--sm">+ {t(`create.${c}`)}</Link>
            ))}
          </nav>}
        </div>
        {offers.length === 0 ? (
          <div className="zp-panel !flex-row flex-wrap items-center justify-between !gap-6 overflow-hidden">
            <div className="flex min-w-0 flex-1 basis-[22rem] flex-col gap-5">
              <p className="max-w-[40rem] text-body-lg text-text-muted">{t("noOffers")}</p>
              <div className="flex flex-wrap gap-3">
                {creates.map((c, i) => (
                  <ButtonLink key={c} href={`/dashboard/new/${c}`} variant={i === 0 ? "primary" : "default"} className="max-sm:w-full">
                    + {t(`create.${c}`)}
                  </ButtonLink>
                ))}
              </div>
            </div>
            <EmptyVignette label={t("offersTitle")} count="0" icon="ticket" className="max-md:hidden" />
          </div>
        ) : (
          <>
            <div className="hidden lg:block">
              <Table>
                <thead>
                  <tr>
                    <th scope="col">{t("colTitle")}</th>
                    <th scope="col">{t("colType")}</th>
                    <th scope="col" className="num">{t("colSales")}</th>
                    <th scope="col" className="act"><span className="sr-only">{t("colActions")}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {offers.map((o) => (
                    <tr key={o.id}>
                      <td className="font-medium">{o.title}</td>
                      <td><Kind>{t(`types.${o.type}`)}</Kind></td>
                      <td className="num font-sans tabular-nums">{sales(t, o.type, paid.get(o.id) ?? 0, o.capacity)}
                        {members.has(o.id) && <span className="block text-body-sm text-text-muted">{members.get(o.id)}</span>}
                      </td>
                      <td className="act"><OfferActions t={t} id={o.id} slug={o.slug} type={o.type} /></td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <ul className="zp-list lg:hidden">
              {offers.map((o) => (
                <li key={o.id} className="flex-col items-start gap-1">
                  <span className="font-medium">{o.title}</span>
                  <span className="text-body-sm text-text-muted">
                    {t(`types.${o.type}`)} · {sales(t, o.type, paid.get(o.id) ?? 0, o.capacity)}
                    {members.has(o.id) && <> · {members.get(o.id)}</>}
                  </span>
                  <span className="flex flex-wrap gap-x-5"><OfferActions t={t} id={o.id} slug={o.slug} type={o.type} /></span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="zp-sec scroll-mt-6" id="orders" aria-labelledby="orders-h">
        <h2 id="orders-h">{t("ordersTitle")}</h2>
        {recent.length === 0 ? (
          <p className="zp-panel text-body-lg text-text-muted">{t("noOrders")}</p>
        ) : (
          <>
            <div className="hidden lg:block">
              <Table>
                <thead>
                  <tr>
                    <th scope="col">{t("colOffer")}</th>
                    <th scope="col">{t("colPass")}</th>
                    <th scope="col">{t("colStatus")}</th>
                    <th scope="col" className="num">{t("colReceived")}</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((r) => {
                    const st = ORDER_STATUS[r.status] ?? ORDER_STATUS.awaiting;
                    return (
                      <tr key={r.id}>
                        <td>{byId.get(r.offerId)?.title}</td>
                        <td>
                          <PassNumber value={fingerprint(r.pubkey)} />
                          {r.memoPubkeyMatch === false && <span className="ml-3 text-caption text-warning">{t("memoOther")}</span>}
                        </td>
                        <td><Status kind={st.kind}>{ts(st.key)}</Status></td>
                        <td className={`num ${r.status === "underpaid" ? "text-warning" : ""}`}>{zatToZec(r.receivedZat)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </div>
            <ul className="zp-list lg:hidden">
              {recent.map((r) => {
                const st = ORDER_STATUS[r.status] ?? ORDER_STATUS.awaiting;
                return (
                  <li key={r.id} className="flex-col items-start gap-1">
                    <span className="flex w-full items-baseline justify-between gap-4">
                      <span className="min-w-0 truncate">{byId.get(r.offerId)?.title}</span>
                      <span className={`font-mono text-code ${r.status === "underpaid" ? "text-warning" : ""}`}>{zatToZec(r.receivedZat)}</span>
                    </span>
                    <span className="flex w-full flex-wrap items-baseline justify-between gap-x-4">
                      <PassNumber value={fingerprint(r.pubkey)} />
                      <Status kind={st.kind}>{ts(st.key)}</Status>
                    </span>
                    {r.memoPubkeyMatch === false && <span className="text-caption text-warning">{t("memoOther")}</span>}
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <Note>{t("ordersNote")}</Note>
      </section>

      <section className="zp-sec" aria-labelledby="tools-h">
        <h2 id="tools-h">{t("toolsTitle")}</h2>
        <nav aria-labelledby="tools-h" className="flex flex-wrap gap-2">
          <Link href="/dashboard/streams" className="zp-btn zp-btn--sm">{tStream("dash.pageTitle")}</Link>
          <Link href="/dashboard/paywall" className="zp-btn zp-btn--sm">{tPay("title")}</Link>
          <Link href="/dashboard/telegram" className="zp-btn zp-btn--sm">Telegram</Link>
          <Link href="/dashboard/spends" className="zp-btn zp-btn--sm">{t("spends")}</Link>
          <Link href="/dashboard/wallet" className="zp-btn zp-btn--sm">{t("wallet")}</Link>
        </nav>
      </section>
    </main>
  );
}

type T = Awaited<ReturnType<typeof getTranslations<"dashboard">>>;

function sales(t: T, type: string, n: number, capacity: number | null) {
  return type === "event" && capacity ? t("soldOf", { paid: n, capacity }) : t("paidN", { count: n });
}

function OfferActions({ t, id, slug, type }: { t: T; id: string; slug: string; type: string }) {
  return (
    <>
      <Link href={`/o/${slug}`}>{t("open")}</Link>
      {type === "event" && <Link href={`/dashboard/new/event/${id}`}>{t("checkerLink")}</Link>}
    </>
  );
}
