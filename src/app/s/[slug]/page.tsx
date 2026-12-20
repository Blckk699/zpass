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
import { Kind, Status } from "@/components/ui/Status";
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
    <main className="zp-container flex flex-col items-center pt-6 pb-12 lg:pt-12">
      <div className="flex w-full max-w-[34rem] flex-col gap-10">
        <header className="flex flex-col gap-3 text-center">
          <Kind>{t("kind")}</Kind>
          <h1 className="text-display-md break-words lg:text-display-lg">{offer.title}</h1>
          {org && (
            <p className="flex flex-wrap items-center justify-center gap-x-3 text-body text-text-muted">
              <span>{org.name}</span>
              {org.verified && <Status kind="verified">{t("verified")}</Status>}
            </p>
          )}
          {offer.descriptionMd && (
            <div className="text-body-lg text-text-muted">
              <Text>{offer.descriptionMd}</Text>
            </div>
          )}
        </header>

        <StreamDonate offerId={offer.id} offerTitle={offer.title} rate={rate} />
        <Note>{t("privacy")}</Note>

        <section aria-labelledby="stream-recent" className="zp-sec">
          <h2 id="stream-recent">{t("recentTitle")}</h2>
          {messages.length === 0 ? (
            <p className="text-text-muted">{t("recentEmpty")}</p>
          ) : (
            <Rows>
              {messages.map((m, i) => (
                <li key={i} className="items-start">
                  <p className="min-w-0 flex-1 break-words">{m.message}</p>
                  <p className="zp-amt"><span>{zatToZec(m.amountZat)} ZEC</span></p>
                </li>
              ))}
            </Rows>
          )}
        </section>
      </div>
    </main>
  );
}
