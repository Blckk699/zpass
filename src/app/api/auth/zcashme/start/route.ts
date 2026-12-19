// GET /api/auth/zcashme/start — begin "Sign in with Zcash" (OIDC code + PKCE at auth.zcash.me, ticket #10).
import { NextResponse } from "next/server";
import { authorizationUrl, discover, encodePending, newPendingLogin, OIDC_COOKIE, OIDC_COOKIE_MAX_AGE, oidcConfig } from "../../oidc";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const cfg = oidcConfig(url.origin);
  if (!cfg) return new NextResponse(null, { status: 303, headers: { Location: "/login?error=oidc_disabled" } });
  try {
    const d = await discover(cfg.issuer);
    const pending = newPendingLogin();
    const res = new NextResponse(null, { status: 303, headers: { Location: authorizationUrl(d, cfg, pending) } });
    res.cookies.set(OIDC_COOKIE, encodePending(pending), {
      path: "/api/auth/zcashme", httpOnly: true, sameSite: "lax", maxAge: OIDC_COOKIE_MAX_AGE, secure: cfg.redirectUri.startsWith("https:"),
    });
    return res;
  } catch (e) {
    console.error("zcashme start failed:", e instanceof Error ? e.message : "error");
    return new NextResponse(null, { status: 303, headers: { Location: "/login?error=oidc_unavailable" } });
  }
}
