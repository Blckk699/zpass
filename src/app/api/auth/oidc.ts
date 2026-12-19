// "Sign in with Zcash" (ticket #10): OIDC Authorization Code + PKCE against auth.zcash.me, no dependencies.
// auth.zcash.me facts (checked 19.12.2026 against /.well-known/openid-configuration and
// github.com/zcashme/zcash-verification-service/integrations): public clients with PKCE S256 and no secret,
// id_token signed RS256/PS256, `sub` = the user's Zcash unified address, clients are hardcoded in the auth service
// (no dynamic registration). So the flow is enabled only when ZCASHME_CLIENT_ID is configured.
import crypto from "node:crypto";

export const DEFAULT_ISSUER = "https://auth.zcash.me";
export const OIDC_COOKIE = "zpass_oidc";
export const OIDC_COOKIE_MAX_AGE = 10 * 60; // seconds

export interface OidcConfig {
  issuer: string;
  clientId: string;
  redirectUri: string;
}

/** Null when the flow is not configured (no registered client). */
export function oidcConfig(origin: string, env: NodeJS.ProcessEnv = process.env): OidcConfig | null {
  const clientId = env.ZCASHME_CLIENT_ID?.trim();
  if (!clientId) return null;
  const base = (env.ZPASS_PUBLIC_URL?.trim() || origin).replace(/\/$/, "");
  return {
    issuer: (env.ZCASHME_ISSUER?.trim() || DEFAULT_ISSUER).replace(/\/$/, ""),
    clientId,
    redirectUri: `${base}/api/auth/zcashme/callback`,
  };
}

const b64url = (b: Buffer) => b.toString("base64url");

export interface PendingLogin {
  state: string;
  nonce: string;
  verifier: string;
}

export function newPendingLogin(): PendingLogin {
  return { state: b64url(crypto.randomBytes(32)), nonce: b64url(crypto.randomBytes(32)), verifier: b64url(crypto.randomBytes(32)) };
}

export function pkceChallenge(verifier: string): string {
  return b64url(crypto.createHash("sha256").update(verifier).digest());
}

export function encodePending(p: PendingLogin): string {
  return b64url(Buffer.from(JSON.stringify(p)));
}

export function decodePending(v: string | undefined): PendingLogin | null {
  if (!v) return null;
  try {
    const p = JSON.parse(Buffer.from(v, "base64url").toString("utf8"));
    if (typeof p?.state === "string" && typeof p?.nonce === "string" && typeof p?.verifier === "string") return p;
  } catch {}
  return null;
}

/** Constant-time string comparison. */
export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export interface Discovery {
  authorization_endpoint: string;
  token_endpoint: string;
  jwks_uri: string;
  userinfo_endpoint?: string;
  issuer: string;
}

export function authorizationUrl(d: Discovery, cfg: OidcConfig, p: PendingLogin): string {
  const u = new URL(d.authorization_endpoint);
  u.searchParams.set("client_id", cfg.clientId);
  u.searchParams.set("redirect_uri", cfg.redirectUri);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", "openid profile");
  u.searchParams.set("code_challenge", pkceChallenge(p.verifier));
  u.searchParams.set("code_challenge_method", "S256");
  u.searchParams.set("state", p.state);
  u.searchParams.set("nonce", p.nonce);
  return u.toString();
}

type Fetch = typeof fetch;

async function getJson<T>(f: Fetch, url: string, init?: RequestInit): Promise<T> {
  const res = await f(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`OIDC ${new URL(url).pathname}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

export async function discover(issuer: string, f: Fetch = fetch): Promise<Discovery> {
  const d = await getJson<Discovery>(f, `${issuer}/.well-known/openid-configuration`);
  if (d.issuer.replace(/\/$/, "") !== issuer) throw new Error("OIDC issuer mismatch in discovery");
  return d;
}

export interface Jwk extends crypto.JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

export interface IdClaims {
  sub: string;
  name?: string | null;
  preferred_username?: string | null;
  username?: string | null;
  zcash_unified_address?: string;
  [k: string]: unknown;
}

const ALGS: Record<string, { hash: string; pss: boolean }> = {
  RS256: { hash: "sha256", pss: false },
  PS256: { hash: "sha256", pss: true },
};

/** Verify an id_token's signature (RS256/PS256 via JWKS) and its iss/aud/exp/nonce claims. */
export function verifyIdToken(
  token: string,
  jwks: { keys: Jwk[] },
  expect: { issuer: string; clientId: string; nonce: string; now?: number },
): IdClaims {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("id_token: malformed");
  const [h, p, s] = parts;
  const header = JSON.parse(Buffer.from(h, "base64url").toString("utf8")) as { alg?: string; kid?: string };
  const alg = ALGS[header.alg ?? ""];
  if (!alg) throw new Error(`id_token: unsupported alg ${header.alg}`);
  const candidates = jwks.keys.filter((k) => k.kty === "RSA" && (!header.kid || k.kid === header.kid) && (!k.use || k.use === "sig"));
  const ok = candidates.some((jwk) => {
    try {
      const key = crypto.createPublicKey({ key: jwk, format: "jwk" });
      return crypto.verify(
        alg.hash,
        Buffer.from(`${h}.${p}`),
        alg.pss ? { key, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST } : key,
        Buffer.from(s, "base64url"),
      );
    } catch {
      return false;
    }
  });
  if (!ok) throw new Error("id_token: bad signature");

  const c = JSON.parse(Buffer.from(p, "base64url").toString("utf8")) as IdClaims & {
    iss?: string; aud?: string | string[]; exp?: number; iat?: number; nonce?: string; azp?: string;
  };
  const now = Math.floor((expect.now ?? Date.now()) / 1000);
  if (c.iss?.replace(/\/$/, "") !== expect.issuer) throw new Error("id_token: wrong issuer");
  const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
  if (!aud.includes(expect.clientId)) throw new Error("id_token: wrong audience");
  if (aud.length > 1 && c.azp !== expect.clientId) throw new Error("id_token: wrong azp");
  if (typeof c.exp !== "number" || c.exp + 60 < now) throw new Error("id_token: expired");
  if (typeof c.iat === "number" && c.iat - 60 > now) throw new Error("id_token: issued in the future");
  if (typeof c.nonce !== "string" || !safeEqual(c.nonce, expect.nonce)) throw new Error("id_token: nonce mismatch");
  if (typeof c.sub !== "string" || !c.sub) throw new Error("id_token: no sub");
  return c;
}

/** Callback: exchange the code (PKCE, public client) and return the verified profile. */
export async function completeLogin(
  cfg: OidcConfig,
  pending: PendingLogin,
  params: URLSearchParams,
  f: Fetch = fetch,
): Promise<{ sub: string; name: string | null; username: string | null }> {
  const err = params.get("error");
  if (err) throw new Error(`OIDC provider error: ${err}`);
  const state = params.get("state") ?? "";
  if (!safeEqual(state, pending.state)) throw new Error("OIDC: state mismatch");
  const iss = params.get("iss");
  if (iss && iss.replace(/\/$/, "") !== cfg.issuer) throw new Error("OIDC: iss mismatch");
  const code = params.get("code");
  if (!code) throw new Error("OIDC: no code");

  const d = await discover(cfg.issuer, f);
  const tokens = await getJson<{ id_token?: string; access_token?: string }>(f, d.token_endpoint, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: cfg.redirectUri,
      client_id: cfg.clientId,
      code_verifier: pending.verifier,
    }),
  });
  if (!tokens.id_token) throw new Error("OIDC: no id_token");
  const jwks = await getJson<{ keys: Jwk[] }>(f, d.jwks_uri);
  const claims = verifyIdToken(tokens.id_token, jwks, { issuer: cfg.issuer, clientId: cfg.clientId, nonce: pending.nonce });

  let name = claims.name ?? null;
  let username = claims.preferred_username ?? claims.username ?? null;
  if ((!name || !username) && tokens.access_token && d.userinfo_endpoint) {
    const info = await getJson<IdClaims>(f, d.userinfo_endpoint, { headers: { authorization: `Bearer ${tokens.access_token}` } }).catch(() => null);
    if (info && info.sub === claims.sub) {
      name ??= info.name ?? null;
      username ??= info.preferred_username ?? info.username ?? null;
    }
  }
  return { sub: claims.sub, name, username };
}
