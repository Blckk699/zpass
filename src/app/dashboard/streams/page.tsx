// /dashboard/streams (#36): the organizer's streamer pages, their OBS overlay links (secret) and the donation
// messages, each of which can be hidden from the overlay and the public page.
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { getDb, schema } from "@/db";
import { getOrganizer } from "@/lib/session";
import { zatToZec } from "@/lib/protocol";
import { maskProfanity } from "@/lib/stream";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Note } from "@/components/ui/Note";
import { Rows } from "@/components/ui/Table";
import { CopyLink } from "../new/event/CopyLink";
import { NewStreamForm } from "./NewStreamForm";
import { rotateOverlayToken, setMessageHidden } from "./actions";
import { PageHead } from "@/app/dashboard/_components/PageHead";

export async function generateMetadata() {
  const t = await getTranslations("stream");
  return { title: t("dash.pageTitle") };
}

export default async function StreamsPage() {
  const t = await getTranslations("stream");
  const org = await getOrganizer();
  if (!org) {
    return (
      <main>
        <EmptyState
          title={t("dash.pageTitle")}
          body={t("dash.loggedOut")}
          actions={<ButtonLink href="/dashboard" variant="primary" size="lg">{t("dash.back")}</ButtonLink>}
        />
      </main>
    );
  }
  const db = getDb();
  const streams = db
    .select()
    .from(schema.offers)
    .where(and(eq(schema.offers.organizerId, org.id), isNotNull(schema.offers.overlayToken)))
    .orderBy(desc(schema.offers.createdAt))
    .all();
  const donations = streams.length
    ? db
        .select({
          id: schema.orders.id,
          offerId: schema.orders.offerId,
          receivedZat: schema.orders.receivedZat,
          message: schema.orders.donorMessage,
          hidden: schema.orders.donorMessageHidden,
        })
        .from(schema.orders)
        .where(and(inArray(schema.orders.offerId, streams.map((s) => s.id)), eq(schema.orders.status, "paid")))
        .orderBy(desc(schema.orders.paidAt))
        .limit(200)
        .all()
    : [];

  return (
    <main className="flex flex-col gap-12">
      <PageHead back={t("dash.back")} title={t("dash.pageTitle")} lead={t("dash.intro")} />

      {streams.map((s) => {
        const rows = donations.filter((d) => d.offerId === s.id).slice(0, 30);
        return (
          <section key={s.id} className="zp-block gap-6" aria-labelledby={`st-${s.id}`}>
            <h2 id={`st-${s.id}`} className="text-title-lg break-words">{s.title}</h2>
            <div className="flex flex-col gap-2">
              <p id={`pub-${s.id}`} className="zp-field__label">{t("dash.publicLink")}</p>
              <CopyLink path={`/s/${s.slug}`} labelledBy={`pub-${s.id}`} />
            </div>
            <div className="flex flex-col gap-2">
              <p id={`ov-${s.id}`} className="zp-field__label">{t("dash.overlayLink")}</p>
              <CopyLink path={`/overlay#t=${s.overlayToken}`} secret labelledBy={`ov-${s.id}`} />
              <Note>{t("dash.overlayHint")}</Note>
              <div className="flex flex-wrap gap-x-6">
                <a href={`/overlay#t=${s.overlayToken}&test=1`} target="_blank" rel="noreferrer" className="zp-btn zp-btn--text">{t("dash.testAlert")}</a>
                <form action={rotateOverlayToken}>
                  <input type="hidden" name="offerId" value={s.id} />
                  <button type="submit" className="zp-btn zp-btn--text">{t("dash.rotate")}</button>
                </form>
              </div>
            </div>
            <h3 className="text-title-sm">{t("dash.donations")}</h3>
            {rows.length === 0 ? (
              <p className="text-text-muted">{t("recentEmpty")}</p>
            ) : (
              <Rows>
                {rows.map((d) => (
                  <li key={d.id} className="items-start">
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="font-mono text-code">{zatToZec(d.receivedZat)} ZEC</span>
                      {d.message ? (
                        <span className={`break-words ${d.hidden ? "text-text-muted line-through" : ""}`}>{maskProfanity(d.message)}</span>
                      ) : (
                        <span className="text-text-muted">{t("dash.noMessage")}</span>
                      )}
                    </div>
                    {d.message && (
                      <form action={setMessageHidden}>
                        <input type="hidden" name="offerId" value={s.id} />
                        <input type="hidden" name="orderId" value={d.id} />
                        <input type="hidden" name="hidden" value={d.hidden ? "0" : "1"} />
                        <button type="submit" className="zp-btn zp-btn--text">{d.hidden ? t("dash.show") : t("dash.hide")}</button>
                      </form>
                    )}
                  </li>
                ))}
              </Rows>
            )}
          </section>
        );
      })}

      <div className="zp-split">
        <section className="zp-panel" aria-labelledby="new-stream">
          <h2 id="new-stream" className="text-title-lg">{t("dash.newTitle")}</h2>
          <NewStreamForm />
        </section>
        {/* The same sample alert as the public stream page, so the organizer sees what the overlay does. */}
        <div className="flex flex-col gap-4 max-lg:hidden">
          <div className="zp-mock" role="img" aria-label={t("previewLabel")}>
            <span className="zp-mock__live">{t("previewLive")}</span>
            <div className="zp-mock__code" aria-hidden>
              {[62, 44, 78, 36, 58, 70, 30, 52].map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}
            </div>
            <span className="zp-mock__cam" aria-hidden />
            <div className="zp-mock__alert" aria-hidden>
              <p className="zp-mock__kicker">{t("overlay.kicker")}</p>
              <p className="zp-mock__amount">+0.05 <span>ZEC</span></p>
              <p className="zp-mock__msg">{t("previewMessage")}</p>
            </div>
          </div>
          <p className="text-body-sm text-text-muted">{t("previewNote")}</p>
        </div>
      </div>
    </main>
  );
}
