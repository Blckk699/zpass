// POST /api/organizer { name } — "create organizer without account" (ticket #10, hardened in #64).
// Returns the private sign-in link once (token in the fragment) and opens a session for this browser.
// Refuses cross-site and non-JSON requests, and never replaces a session that is already open here.
// GET → the signed-in organizer (no secrets).
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { guardWrite } from "@/lib/http-guard";
import { createOrgSession, getOrganizer, loginLinkPath, setOrgCookie } from "@/lib/session";
import { createOrganizer, organizerView } from "./organizer";
import { errorResponse, isHttps, limited, noStore, readJson } from "./http";

export async function GET() {
  const org = await getOrganizer();
  if (!org) return Response.json({ error: "unauthorized" }, { status: 401, headers: noStore });
  return Response.json(organizerView(org), { headers: noStore });
}

export async function POST(req: Request) {
  const bad = guardWrite(req);
  if (bad) return bad;
  if (await getOrganizer()) return Response.json({ error: "already_signed_in" }, { status: 409, headers: noStore });
  const rl = limited(req);
  if (rl) return rl;
  try {
    const body = await readJson(req);
    const db = getDb();
    const { id, adminToken } = createOrganizer(db, body.name);
    const session = createOrgSession(id, { db });
    const res = NextResponse.json({ loginPath: loginLinkPath(adminToken) }, { status: 201, headers: noStore });
    return setOrgCookie(res, session.token, isHttps(req));
  } catch (e) {
    return errorResponse(e, "createOrganizer");
  }
}
