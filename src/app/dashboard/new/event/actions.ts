"use server";
import { redirect } from "next/navigation";
import { getOrganizer } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { createEvent, parseEventInput, rotateCheckerToken, type EventField, type FieldError } from "@/app/check/_lib/events";

export interface NewEventState {
  errors?: Partial<Record<EventField, FieldError>>;
  values?: Record<string, string>;
}

const FIELDS = ["title", "description", "price", "capacity", "startsAt", "startsLocal", "validityDays"] as const;

export async function createEventAction(_prev: NewEventState, formData: FormData): Promise<NewEventState> {
  const org = await getOrganizer();
  if (!org) redirect("/dashboard");
  const raw: Record<string, string> = {};
  for (const f of FIELDS) {
    const v = formData.get(f);
    raw[f] = typeof v === "string" ? v : "";
  }
  const parsed = parseEventInput(raw);
  if (!parsed.ok) return { errors: parsed.errors, values: raw };
  const ev = createEvent(org.id, parsed.value);
  redirect(`/dashboard/new/event/${ev.id}`);
}

/** #64: replace the door-check link of an event (e.g. after a volunteer leaves). The old link stops working. */
export async function rotateCheckerAction(formData: FormData): Promise<void> {
  const org = await getOrganizer();
  if (!org) redirect("/dashboard");
  const offerId = String(formData.get("offerId") ?? "");
  if (!rotateCheckerToken(org.id, offerId)) return;
  revalidatePath(`/dashboard/new/event/${offerId}`);
}
