// POST /api/organizer { name } — "create organizer without account" (ticket #10).
// Returns the private login link once and signs this browser in. GET → the signed-in organizer (no secrets).
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { getOrganizer } from "@/lib/session";
import { createOrganizer, organizerView } from "./organizer";
import { errorResponse, isHttps, limited, noStore, readJson, sessionCookie } from "./http";

export async function GET() {
  const org = await getOrganizer();
  if (!org) return Response.json({ error: "unauthorized" }, { status: 401, headers: noStore });
  return Response.json(organizerView(org), { headers: noStore });
}

export async function POST(req: Request) {
  const rl = limited(req);
  if (rl) return rl;
  try {
    const body = await readJson(req);
    const { adminToken } = createOrganizer(getDb(), body.name);
    const res = NextResponse.json({ loginPath: `/dashboard?k=${adminToken}` }, { status: 201, headers: noStore });
    res.cookies.set(sessionCookie(adminToken, isHttps(req)));
    return res;
  } catch (e) {
    return errorResponse(e, "createOrganizer");
  }
}
