"use server";
// #64: replace the private sign-in link. The old link (and any cookie set from it before #64) stops working and every
// other session ends; this device stays signed in with a fresh session. The new link is returned once.
import { cookies, headers } from "next/headers";
import { getDb } from "@/db";
import {
  ORG_COOKIE,
  ORG_COOKIE_SECURE,
  ORG_SESSION_TTL_MS,
  createOrgSession,
  getOrganizer,
  loginLinkPath,
  rotateLinkToken,
} from "@/lib/session";

export async function rotateLoginLink(): Promise<{ ok: true; path: string } | { ok: false }> {
  const org = await getOrganizer();
  if (!org) return { ok: false };
  const db = getDb();
  // Open a new session first, keep only it: whatever the current cookie was (legacy token or session), this device
  // continues on the new session.
  const session = createOrgSession(org.id, { db });
  const token = rotateLinkToken(org.id, session.token, db);
  const h = await headers();
  const secure = h.get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production";
  const jar = await cookies();
  jar.set({ name: secure ? ORG_COOKIE_SECURE : ORG_COOKIE, value: session.token, path: "/", httpOnly: true, sameSite: "lax", secure, maxAge: Math.floor(ORG_SESSION_TTL_MS / 1000) });
  if (secure) jar.set({ name: ORG_COOKIE, value: "", path: "/", maxAge: 0 });
  return { ok: true, path: loginLinkPath(token) };
}
