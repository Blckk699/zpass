"use server";
import { inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { offers, type OfferType } from "@/db/schema";

/** Offer type per offer id, for the "My passes" rows (public facts; the passes themselves stay in the browser). */
export async function offerKinds(ids: string[]): Promise<Record<string, OfferType>> {
  const clean = [...new Set(ids)].filter((id) => typeof id === "string" && /^[0-9a-z_-]{1,64}$/i.test(id)).slice(0, 200);
  if (clean.length === 0) return {};
  const rows = getDb().select({ id: offers.id, type: offers.type }).from(offers).where(inArray(offers.id, clean)).all();
  return Object.fromEntries(rows.map((r) => [r.id, r.type]));
}
