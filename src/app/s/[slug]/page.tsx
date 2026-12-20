// Streamer donation page (#36): /s/<slug>. Viewers pick an amount, add an optional message (it rides in the encrypted
// memo) and pay on /pay/<orderId> with the usual QR + ZIP-321 request. Donors stay anonymous: only amount + message.
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { getDb, schema } from "@/db";
import { getKztPerZec } from "@/lib/rates";
import { loadStreamBySlug, recentMessages } from "@/lib/stream";
import { zatToZec } from "@/lib/protocol";
import { Text } from "@/components/shell/Text";
import { Status } from "@/components/ui/Status";
import { CoinStack } from "@/components/art";
import { Note } from "@/components/ui/Note";
import { Rows } from "@/components/ui/Table";
import { StreamDonate } from "./StreamDonate";

function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

function load(rawSlug: string) {
  const db = getDb();
  const offer = loadStreamBySlug(db, decodeSlug(rawSlug));
  if (!offer) return null;
  const org = db
    .select({ name: schema.organizers.profileName, verified: schema.organizers.addressVerified })
    .from(schema.organizers)
    .where(eq(schema.organizers.id, offer.organizerId))
    .get();
  return { offer, org, messages: recentMessages(db, offer.id, 8) };
}

export async function generateMetadata({ params }: PageProps<"/s/[slug]">) {
  const data = load((await params).slug);
  return data ? { title: data.offer.title } : {};
}

export default async function StreamPage({ params }: PageProps<"/s/[slug]">) {
  const data = load((await params).slug);
  if (!data) notFound();
  const { offer, org, messages } = data;
  const t = await getTranslations("stream");
  const ts = await getTranslations("shell");
  const rate = await getKztPerZec().catch(() => null);

  return (
    <main className="zp-container flex flex-col gap-6 pt-6 pb-12 lg:pt-12">
      <div className="zp-split">
        <section className="zp-block zp-block--ink gap-6 overflow-hidden" aria-labelledby="stream-h">
          <CoinStack className="pointer-events-none absolute -right-6 -bottom-6 w-40 opacity-90 lg:w-56" />
          <span className="zp-tag">{t("kind")}</span>
          <h1 id="stream-h" className="text-display-md break-words">{offer.title}</h1>
          {org && (
            <p className="flex flex-wrap items-center gap-x-3 text-body text-text-muted">
              <span>{org.name}</span>
              {org.verified && <Status kind="verified">{t("verified")}</Status>}
            </p>
          )}
          {offer.descriptionMd && (
            <div className="relative max-w-[32rem] text-body-lg text-text-muted">
              <Text>{offer.descriptionMd}</Text>
            </div>
          )}
          <div className="relative mt-auto flex flex-col gap-3 pr-24 lg:pr-40">
            <h2 className="text-title-sm">{t("recentTitle")}</h2>
            {messages.length === 0 ? (
              <p className="text-text-muted">{t("recentEmpty")}</p>
            ) : (
              <Rows>
                {messages.map((m, i) => (
                  <li key={i} className="items-start">
                    <p className="min-w-0 flex-1 break-words">{m.message}</p>
                    <p className="zp-amt"><span className="text-accent-text">{zatToZec(m.amountZat)} ZEC</span></p>
                  </li>
                ))}
              </Rows>
            )}
          </div>
        </section>

        <section className="zp-panel zp-panel--side justify-center" aria-label={t("donate")}>
          <StreamDonate offerId={offer.id} offerTitle={offer.title} rate={rate} />
          <Note>{t("privacy")}</Note>
        </section>
      </div>

      {/* Same lower half as the offer pages: how it works (step 3 = the overlay) beside a sample of the alert. */}
      <div className="zp-split mt-6 lg:mt-10">
        <section className="flex flex-col gap-4" aria-labelledby="stream-preview">
          <h2 id="stream-preview" className="text-title-lg">{t("previewTitle")}</h2>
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
          <Note>{t("previewNote")}</Note>
        </section>
        <section className="flex flex-col gap-6 lg:pl-6" aria-labelledby="stream-how">
          <h2 id="stream-how" className="text-title-lg">{ts("howTitle")}</h2>
          <ol className="zp-flow zp-flow--sm zp-flow--stack">
            {(["pay", "pass", "prove"] as const).map((s, i) => (
              <li key={s}>
                <span className="zp-flow__n" aria-hidden>{i + 1}</span>
                <div>
                  <h3>{s === "prove" ? t("how3.title") : ts(`steps.${s}.title`)}</h3>
                  <p className="text-text-muted">{s === "prove" ? t("how3.body") : ts(`steps.${s}.body`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>
  );
}
