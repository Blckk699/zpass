// Organizer sessions (server only), hardened in #64.
// - The sign-in link carries a 256-bit token in the URL fragment (/login/link#k=<token>); the DB keeps only its SHA-256.
// - Signing in (link POST, zcash.me callback, organizer creation) creates a separate random session token; the cookie
//   holds that, the DB keeps its SHA-256 with an expiry. Logout deletes the row. Rotating the link ends every session.
// - Cookie: `__Host-zpass_org` over HTTPS (no Domain, Secure, Path=/), `zpass_org` on plain-HTTP dev.
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { and, eq, gt, lt, ne } from "drizzle-orm";
import { getDb, schema, type DB } from "@/db";

export const ORG_COOKIE = "zpass_org";
export const ORG_COOKIE_SECURE = "__Host-zpass_org";
export const ORG_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type Organizer = typeof schema.organizers.$inferSelect;

const TOKEN_RE = /^[0-9a-f]{64}$/;

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function newToken(): string {
  return randomBytes(32).toString("hex");
}

/** The organizer a sign-in link token belongs to, or null. */
export function organizerForLinkToken(token: unknown, db: DB = getDb()): Organizer | null {
  if (typeof token !== "string" || !TOKEN_RE.test(token)) return null;
  return db.select().from(schema.organizers).where(eq(schema.organizers.adminTokenHash, hashToken(token))).get() ?? null;
}

export function createOrgSession(organizerId: string, opts: { db?: DB; now?: number } = {}): { token: string; expiresAt: number } {
  const db = opts.db ?? getDb();
  const now = opts.now ?? Date.now();
  const token = newToken();
  const expiresAt = now + ORG_SESSION_TTL_MS;
  db.delete(schema.organizerSessions).where(lt(schema.organizerSessions.expiresAt, now)).run(); // opportunistic cleanup
  db.insert(schema.organizerSessions).values({ tokenHash: hashToken(token), organizerId, expiresAt, createdAt: now }).run();
  return { token, expiresAt };
}

/**
 * The organizer for a session cookie value. Transition: cookies set before #64 hold the sign-in token itself; they are
 * still accepted (matched against adminTokenHash) until the organizer rotates the link or the cookie expires.
 */
export function organizerForSessionToken(token: string | undefined | null, opts: { db?: DB; now?: number } = {}): Organizer | null {
  if (!token || !TOKEN_RE.test(token)) return null;
  const db = opts.db ?? getDb();
  const h = hashToken(token);
  const row = db
    .select({ org: schema.organizers })
    .from(schema.organizerSessions)
    .innerJoin(schema.organizers, eq(schema.organizers.id, schema.organizerSessions.organizerId))
    .where(and(eq(schema.organizerSessions.tokenHash, h), gt(schema.organizerSessions.expiresAt, opts.now ?? Date.now())))
    .get();
  if (row) return row.org;
  return db.select().from(schema.organizers).where(eq(schema.organizers.adminTokenHash, h)).get() ?? null;
}

export function endOrgSession(token: string | undefined | null, db: DB = getDb()): void {
  if (!token || !TOKEN_RE.test(token)) return;
  db.delete(schema.organizerSessions).where(eq(schema.organizerSessions.tokenHash, hashToken(token))).run();
}

/**
 * New sign-in link: replaces the stored hash (the old link and old-style cookies stop working) and ends every
 * session except `keepSessionToken` (this device). Returns the new link token; show it once.
 */
export function rotateLinkToken(organizerId: string, keepSessionToken?: string | null, db: DB = getDb()): string {
  const token = newToken();
  db.transaction((tx) => {
    tx.update(schema.organizers).set({ adminTokenHash: hashToken(token), adminToken: null }).where(eq(schema.organizers.id, organizerId)).run();
    const keep = keepSessionToken && TOKEN_RE.test(keepSessionToken) ? hashToken(keepSessionToken) : null;
    tx.delete(schema.organizerSessions)
      .where(keep ? and(eq(schema.organizerSessions.organizerId, organizerId), ne(schema.organizerSessions.tokenHash, keep)) : eq(schema.organizerSessions.organizerId, organizerId))
      .run();
  });
  return token;
}

/** Path of the sign-in link for a token: the token rides in the fragment, which browsers never send to servers. */
export function loginLinkPath(token: string): string {
  return `/login/link#k=${token}`;
}

export async function orgSessionToken(): Promise<string | undefined> {
  const jar = await cookies();
  return jar.get(ORG_COOKIE_SECURE)?.value ?? jar.get(ORG_COOKIE)?.value;
}

export async function getOrganizer(): Promise<Organizer | null> {
  return organizerForSessionToken(await orgSessionToken());
}

export function setOrgCookie(res: NextResponse, token: string, secure: boolean): NextResponse {
  res.cookies.set({
    name: secure ? ORG_COOKIE_SECURE : ORG_COOKIE,
    value: token,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure,
    maxAge: Math.floor(ORG_SESSION_TTL_MS / 1000),
  });
  // Drop the legacy cookie name so an old token-as-cookie does not linger next to the new session.
  if (secure) res.cookies.set({ name: ORG_COOKIE, value: "", path: "/", httpOnly: true, sameSite: "lax", secure, maxAge: 0 });
  return res;
}

export function clearOrgCookies(res: NextResponse, secure: boolean): NextResponse {
  res.cookies.set({ name: ORG_COOKIE, value: "", path: "/", httpOnly: true, sameSite: "lax", secure, maxAge: 0 });
  if (secure) res.cookies.set({ name: ORG_COOKIE_SECURE, value: "", path: "/", httpOnly: true, sameSite: "lax", secure: true, maxAge: 0 });
  return res;
}
