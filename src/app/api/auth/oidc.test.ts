import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  authorizationUrl,
  completeLogin,
  decodePending,
  encodePending,
  newPendingLogin,
  oidcConfig,
  pkceChallenge,
  verifyIdToken,
  type Discovery,
} from "./oidc";

const ISS = "https://auth.zcash.me";
const CLIENT = "zpass";
const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", use: "sig" };
const other = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });

function sign(claims: Record<string, unknown>, opts: { alg?: "RS256" | "PS256"; key?: crypto.KeyObject; kid?: string } = {}) {
  const alg = opts.alg ?? "RS256";
  const h = Buffer.from(JSON.stringify({ alg, kid: opts.kid ?? "k1", typ: "JWT" })).toString("base64url");
  const p = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const key = opts.key ?? privateKey;
  const s = crypto.sign("sha256", Buffer.from(`${h}.${p}`), alg === "PS256"
    ? { key, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST }
    : key);
  return `${h}.${p}.${s.toString("base64url")}`;
}

const NOW = 1_800_000_000_000;
const base = { iss: ISS, aud: CLIENT, sub: "utest1abc", nonce: "n1", exp: NOW / 1000 + 300, iat: NOW / 1000 };
const expectOk = { issuer: ISS, clientId: CLIENT, nonce: "n1", now: NOW };

describe("PKCE / state / nonce helpers", () => {
  it("S256 challenge matches RFC 7636 test vector", () => {
    expect(pkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });

  it("fresh random state, nonce and verifier, round-tripped through the cookie", () => {
    const a = newPendingLogin();
    const b = newPendingLogin();
    expect(a.state).not.toBe(b.state);
    expect(a.verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(decodePending(encodePending(a))).toEqual(a);
    expect(decodePending("garbage")).toBeNull();
    expect(decodePending(undefined)).toBeNull();
  });

  it("authorization URL carries client, redirect, PKCE S256, state and nonce", () => {
    const cfg = oidcConfig("http://localhost:3000", { ZCASHME_CLIENT_ID: CLIENT } as unknown as NodeJS.ProcessEnv)!;
    const p = newPendingLogin();
    const u = new URL(authorizationUrl({ authorization_endpoint: `${ISS}/auth` } as Discovery, cfg, p));
    expect(Object.fromEntries(u.searchParams)).toMatchObject({
      client_id: CLIENT, redirect_uri: "http://localhost:3000/api/auth/zcashme/callback", response_type: "code",
      scope: "openid profile", code_challenge: pkceChallenge(p.verifier), code_challenge_method: "S256", state: p.state, nonce: p.nonce,
    });
  });

  it("is disabled without a client id; public URL overrides the request origin", () => {
    expect(oidcConfig("http://x", {} as unknown as NodeJS.ProcessEnv)).toBeNull();
    expect(oidcConfig("http://x", { ZCASHME_CLIENT_ID: "c", ZPASS_PUBLIC_URL: "https://zpass.systm.kz/" } as unknown as NodeJS.ProcessEnv)!.redirectUri)
      .toBe("https://zpass.systm.kz/api/auth/zcashme/callback");
  });
});

describe("verifyIdToken", () => {
  it("accepts a valid RS256 and PS256 token", () => {
    expect(verifyIdToken(sign(base), { keys: [jwk] }, expectOk).sub).toBe("utest1abc");
    expect(verifyIdToken(sign(base, { alg: "PS256" }), { keys: [jwk] }, expectOk).sub).toBe("utest1abc");
  });

  it.each([
    ["bad signature", sign(base, { key: other.privateKey }), /signature/],
    ["unknown kid", sign(base, { kid: "nope" }), /signature/],
    ["wrong issuer", sign({ ...base, iss: "https://evil" }), /issuer/],
    ["wrong audience", sign({ ...base, aud: "other" }), /audience/],
    ["expired", sign({ ...base, exp: NOW / 1000 - 3600 }), /expired/],
    ["nonce mismatch", sign({ ...base, nonce: "n2" }), /nonce/],
    ["no sub", sign({ ...base, sub: "" }), /sub/],
  ])("rejects %s", (_name, token, err) => {
    expect(() => verifyIdToken(token, { keys: [jwk] }, expectOk)).toThrow(err);
  });

  it("rejects alg none and HS256", () => {
    const h = (alg: string) => Buffer.from(JSON.stringify({ alg })).toString("base64url");
    const p = Buffer.from(JSON.stringify(base)).toString("base64url");
    expect(() => verifyIdToken(`${h("none")}.${p}.`, { keys: [jwk] }, expectOk)).toThrow(/alg/);
    expect(() => verifyIdToken(`${h("HS256")}.${p}.x`, { keys: [jwk] }, expectOk)).toThrow(/alg/);
  });
});

describe("completeLogin", () => {
  const cfg = { issuer: ISS, clientId: CLIENT, redirectUri: "http://localhost:3000/api/auth/zcashme/callback" };
  function fakeFetch(idToken: string, seen: { tokenBody?: URLSearchParams }) {
    return (async (url: string, init?: RequestInit) => {
      const path = new URL(url).pathname;
      const json = (b: unknown) => new Response(JSON.stringify(b), { status: 200 });
      if (path === "/.well-known/openid-configuration") {
        return json({ issuer: ISS, authorization_endpoint: `${ISS}/auth`, token_endpoint: `${ISS}/token`, jwks_uri: `${ISS}/jwks`, userinfo_endpoint: `${ISS}/me` });
      }
      if (path === "/token") {
        seen.tokenBody = new URLSearchParams(String(init?.body));
        return json({ id_token: idToken, access_token: "at" });
      }
      if (path === "/jwks") return json({ keys: [jwk] });
      if (path === "/me") return json({ sub: "utest1abc", name: "Alice", preferred_username: "alice" });
      return new Response("nope", { status: 404 });
    }) as typeof fetch;
  }

  it("checks state, sends the PKCE verifier, verifies the token and fills the profile from userinfo", async () => {
    const pending = { state: "s1", nonce: "n1", verifier: "v".repeat(43) };
    const seen: { tokenBody?: URLSearchParams } = {};
    const token = sign({ ...base, exp: Date.now() / 1000 + 300, iat: Date.now() / 1000 });
    const r = await completeLogin(cfg, pending, new URLSearchParams({ code: "c1", state: "s1", iss: ISS }), fakeFetch(token, seen));
    expect(r).toEqual({ sub: "utest1abc", name: "Alice", username: "alice" });
    expect(Object.fromEntries(seen.tokenBody!)).toMatchObject({ grant_type: "authorization_code", code: "c1", code_verifier: "v".repeat(43), client_id: CLIENT });
  });

  it("rejects a state mismatch before any network call", async () => {
    const pending = { state: "s1", nonce: "n1", verifier: "v" };
    const f = (async () => { throw new Error("network used"); }) as unknown as typeof fetch;
    await expect(completeLogin(cfg, pending, new URLSearchParams({ code: "c", state: "s2" }), f)).rejects.toThrow(/state/);
  });
});
