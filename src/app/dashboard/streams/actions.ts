"use server";
// Streamer dashboard actions (#36): create a stream, rotate its overlay token, hide/show a donor message.
// Every action checks that the offer belongs to the logged-in organizer.
import { revalidatePath } from "next/cache";
import { and, eq, isNotNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { newId, newSecret, slugify } from "@/lib/ids";
import { getOrganizer } from "@/lib/session";
import { parseFundraiserForm } from "../new/fundraiser/validate";

export type StreamFormState = { error?: "errTitle" | "errDescription" | "loggedOut"; values?: { title: string; description: string } };

export async function createStream(_prev: StreamFormState, formData: FormData): Promise<StreamFormState> {
  const org = await getOrganizer();
  if (!org) return { error: "loggedOut" };
  const str = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v : "";
  };
  const values = { title: str("title"), description: str("description") };
  const parsed = parseFundraiserForm({ ...values, goal: "" });
  if ("error" in parsed) return { error: parsed.error === "errDescription" ? "errDescription" : "errTitle", values };
  getDb()
    .insert(schema.offers)
    .values({
      id: newId(),
      organizerId: org.id,
      type: "fundraiser",
      slug: slugify(parsed.title),
      title: parsed.title,
      descriptionMd: parsed.description,
      // Alerts should fire within seconds: a stream donation counts as paid once it is in the mempool.
      minConf: 0,
      overlayToken: newSecret(),
      createdAt: Date.now(),
    })
    .run();
  revalidatePath("/dashboard/streams");
  return {};
}

async function ownStream(offerId: string) {
  const org = await getOrganizer();
  if (!org || typeof offerId !== "string") return null;
  return getDb()
    .select({ id: schema.offers.id })
    .from(schema.offers)
    .where(and(eq(schema.offers.id, offerId), eq(schema.offers.organizerId, org.id), isNotNull(schema.offers.overlayToken)))
    .get();
}

export async function rotateOverlayToken(formData: FormData) {
  const s = await ownStream(String(formData.get("offerId") ?? ""));
  if (!s) return;
  getDb().update(schema.offers).set({ overlayToken: newSecret() }).where(eq(schema.offers.id, s.id)).run();
  revalidatePath("/dashboard/streams");
}

export async function setMessageHidden(formData: FormData) {
  const s = await ownStream(String(formData.get("offerId") ?? ""));
  const orderId = String(formData.get("orderId") ?? "");
  if (!s || !/^[0-9a-f]{32}$/.test(orderId)) return;
  getDb()
    .update(schema.orders)
    .set({ donorMessageHidden: formData.get("hidden") === "1" })
    .where(and(eq(schema.orders.id, orderId), eq(schema.orders.offerId, s.id)))
    .run();
  revalidatePath("/dashboard/streams");
}
