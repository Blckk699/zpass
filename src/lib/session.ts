// Organizer session (server only). Cookie `zpass_org` holds the organizer's adminToken.
// #5 sets it from /dashboard?k=<token> (seeded demo organizer); #10 adds real login on top.
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

export const ORG_COOKIE = "zpass_org";

export type Organizer = typeof schema.organizers.$inferSelect;

export async function getOrganizer(): Promise<Organizer | null> {
  const token = (await cookies()).get(ORG_COOKIE)?.value;
  if (!token) return null;
  const row = getDb().select().from(schema.organizers).where(eq(schema.organizers.adminToken, token)).get();
  return row ?? null;
}
