import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { ORG_COOKIE } from "@/lib/session";

// GET /api/session?k=<adminToken> sets the httpOnly organizer cookie and redirects to /dashboard without the token.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const k = url.searchParams.get("k") ?? "";
  const org = k ? getDb().select({ id: schema.organizers.id }).from(schema.organizers).where(eq(schema.organizers.adminToken, k)).get() : null;
  const res = new NextResponse(null, { status: 303, headers: { Location: "/dashboard" } }); // relative: safe behind proxies
  if (org) {
    res.cookies.set(ORG_COOKIE, k, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30, secure: url.protocol === "https:" });
  }
  return res;
}
