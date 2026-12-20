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
    </main>
  );
}
