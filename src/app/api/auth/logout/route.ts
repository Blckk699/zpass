// POST /api/auth/logout — forget the organizer session on this device (ticket #10).
import { NextResponse } from "next/server";
import { ORG_COOKIE } from "@/lib/session";

export async function POST() {
  const res = new NextResponse(null, { status: 303, headers: { Location: "/login" } });
  res.cookies.set(ORG_COOKIE, "", { path: "/", httpOnly: true, sameSite: "lax", maxAge: 0 });
  return res;
}
