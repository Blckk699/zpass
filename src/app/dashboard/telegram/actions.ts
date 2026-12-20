"use server";
// Organizer actions for the Telegram bot (#39, #40). Codes are one-time and expire in 15 minutes.
import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getOrganizer } from "@/lib/session";
import { createLinkCode, unlinkChat, unlinkOrganizerUsers } from "@/lib/tg/access";

export async function userCodeAction(): Promise<{ code: string } | { error: "auth" }> {
  const org = await getOrganizer();
  if (!org) return { error: "auth" };
  return { code: createLinkCode(getDb(), { organizerId: org.id, kind: "user" }).code };
}

function ownOffer(orgId: string, offerId: unknown) {
  if (typeof offerId !== "string") return null;
  return getDb()
    .select()
    .from(schema.offers)
    .where(and(eq(schema.offers.id, offerId), eq(schema.offers.organizerId, orgId)))
    .get();
}

export async function chatCodeAction(offerId: string): Promise<{ code: string } | { error: "auth" }> {
  const org = await getOrganizer();
  if (!org || !ownOffer(org.id, offerId)) return { error: "auth" };
  return { code: createLinkCode(getDb(), { organizerId: org.id, kind: "chat", offerId }).code };
}

export async function unlinkChatAction(formData: FormData) {
  const org = await getOrganizer();
  const offerId = formData.get("offerId");
  if (!org || !ownOffer(org.id, offerId)) return;
  unlinkChat(getDb(), offerId as string);
  revalidatePath("/dashboard/telegram");
}

export async function unlinkUserAction() {
  const org = await getOrganizer();
  if (!org) return;
  unlinkOrganizerUsers(getDb(), org.id);
  revalidatePath("/dashboard/telegram");
}
