// GET /api/auth/zcashme/callback — finish "Sign in with Zcash": check state, exchange the code with the PKCE
// verifier, verify the id_token (JWKS, iss, aud, exp, nonce), then load or create the organizer (ticket #10).
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/db";
import { completeLogin, decodePending, OIDC_COOKIE, oidcConfig } from "../../oidc";
import { NO_UFVK, upsertZcashMeOrganizer } from "../../../organizer/organizer";
import { isHttps } from "@/lib/http-guard";
import { createOrgSession, setOrgCookie } from "@/lib/session";
import { eq } from "drizzle-orm";
import { schema } from "@/db";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const cfg = oidcConfig(url.origin);
  const fail = (code: string) => {
    const res = new NextResponse(null, { status: 303, headers: { Location: `/login?error=${code}` } });
    res.cookies.set(OIDC_COOKIE, "", { path: "/api/auth/zcashme", maxAge: 0 });
    return res;
  };
  if (!cfg) return fail("oidc_disabled");
  const pending = decodePending((await cookies()).get(OIDC_COOKIE)?.value);
  if (!pending) return fail("oidc_expired");
  try {
    const profile = await completeLogin(cfg, pending, url.searchParams);
    const db = getDb();
    const { id } = upsertZcashMeOrganizer(db, profile);
    const org = db.select({ ufvk: schema.organizers.ufvk }).from(schema.organizers).where(eq(schema.organizers.id, id)).get();
    const res = new NextResponse(null, { status: 303, headers: { Location: org?.ufvk === NO_UFVK ? "/dashboard/wallet" : "/dashboard" } });
    res.cookies.set(OIDC_COOKIE, "", { path: "/api/auth/zcashme", maxAge: 0 });
    // A GET that signs in is fine here: state, nonce and PKCE tie it to the login this browser started.
    return setOrgCookie(res, createOrgSession(id, { db }).token, isHttps(req));
  } catch (e) {
    console.error("zcashme callback failed:", e instanceof Error ? e.message : "error");
    return fail("oidc_failed");
  }
}
