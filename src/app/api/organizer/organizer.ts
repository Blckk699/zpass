// Organizer onboarding (ticket #10): create an organizer, register their UFVK as a zecd fleet watch-only wallet,
// and check the strict binding `z_validateaddress(address).ismine` on that wallet. Server-only.
// Invariant: nothing returned from this module ever contains the UFVK.
import { hashToken } from "@/lib/session";
import { and, eq, ne, sql } from "drizzle-orm";
import type { DB } from "../../../db";
import { organizers } from "../../../db/schema";
import { newId, newSecret } from "../../../lib/ids";
import type { Zecd } from "../../../lib/zecd";

export type ZecdLike = Pick<Zecd, "createWallet" | "isMine" | "blockCount" | "listWallets">;

/** Organizers created before a wallet is registered carry this placeholder instead of a UFVK. */
export const NO_UFVK = "";
/** Testnet Sapling activation: no wallet can have an earlier birthday. */
export const MIN_BIRTHDAY = 280_000;
export const NAME_MAX = 60;

export class OnboardingError extends Error {
  constructor(
    public code:
      | "bad_request"
      | "bad_name"
      | "bad_ufvk"
      | "mainnet_key"
      | "not_full_viewing_key"
      | "bad_birthday"
      | "bad_address"
      | "mainnet_address"
      | "transparent_address"
      | "wallet_exists"
      | "no_wallet"
      | "zecd_rejected"
      | "zecd_unavailable"
      | "limit_reached",
    public status = 400,
  ) {
    super(code);
  }
}

const BECH32 = /^[02-9ac-hj-np-z]+$/;

/** Testnet unified full viewing key (`uviewtest1…`). Throws OnboardingError with a precise reason. */
export function validateUfvk(input: unknown): string {
  if (typeof input !== "string") throw new OnboardingError("bad_ufvk");
  const k = input.trim().toLowerCase();
  if (k.startsWith("uview1")) throw new OnboardingError("mainnet_key");
  if (k.startsWith("uivk") || k.startsWith("zxviews") || k.startsWith("zxviewtestsapling")) {
    throw new OnboardingError("not_full_viewing_key");
  }
  if (!k.startsWith("uviewtest1")) throw new OnboardingError("bad_ufvk");
  const data = k.slice("uviewtest1".length);
  if (data.length < 100 || data.length > 2000 || !BECH32.test(data)) throw new OnboardingError("bad_ufvk");
  return k;
}

export function validateBirthday(input: unknown, tip: number | null): number {
  const n = typeof input === "string" && input.trim() !== "" ? Number(input) : input;
  if (typeof n !== "number" || !Number.isInteger(n) || n < MIN_BIRTHDAY) throw new OnboardingError("bad_birthday");
  if (tip !== null && n > tip) throw new OnboardingError("bad_birthday");
  return n;
}

/** Shielded testnet unified address used for the strict binding. */
export function validateBindingAddress(input: unknown): string {
  if (typeof input !== "string") throw new OnboardingError("bad_address");
  const a = input.trim();
  if (/^u1[02-9ac-hj-np-z]+$/i.test(a)) throw new OnboardingError("mainnet_address");
  if (/^(tm|t2|t1|t3)/.test(a)) throw new OnboardingError("transparent_address");
  if (!/^(utest1|ztestsapling1)[02-9ac-hj-np-z]{40,}$/i.test(a)) throw new OnboardingError("bad_address");
  return a;
}

export function validateName(input: unknown): string {
  if (typeof input !== "string") throw new OnboardingError("bad_name");
  const n = input.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  if (!n || [...n].length > NAME_MAX) throw new OnboardingError("bad_name");
  return n;
}

export const walletName = (organizerId: string) => `org-${organizerId}`;

export interface OrganizerView {
  id: string;
  profileName: string;
  profileUrl: string | null;
  signedInWithZcashMe: boolean;
  hasWallet: boolean;
  walletName: string | null;
  birthday: number | null;
  addressVerified: boolean;
}

type OrgRow = typeof organizers.$inferSelect;

/** Safe projection for APIs and pages: no UFVK, no admin token, no zcash.me address. */
export function organizerView(o: OrgRow): OrganizerView {
  const hasWallet = o.ufvk !== NO_UFVK;
  return {
    id: o.id,
    profileName: o.profileName,
    profileUrl: o.profileUrl,
    signedInWithZcashMe: o.zcashmeSub !== null,
    hasWallet,
    walletName: hasWallet ? o.zecdWallet : null,
    birthday: hasWallet ? o.birthday : null,
    addressVerified: o.addressVerified,
  };
}

/** Max organizers without a zcash.me account, so a public demo cannot be flooded with zecd wallets. */
export function maxOrganizers(env: NodeJS.ProcessEnv = process.env): number {
  const n = Number(env.ZPASS_MAX_ORGANIZERS);
  return Number.isInteger(n) && n > 0 ? n : 50;
}

/**
 * "Create organizer without account": returns the sign-in link token once. Only its SHA-256 is stored (#64);
 * the caller opens a separate session for this browser.
 */
export function createOrganizer(db: DB, name: unknown, opts: { now?: number; limit?: number } = {}) {
  const profileName = validateName(name);
  const count = db.select({ n: sql<number>`count(*)` }).from(organizers).get()?.n ?? 0;
  if (count >= (opts.limit ?? maxOrganizers())) throw new OnboardingError("limit_reached", 429);
  const id = newId();
  const adminToken = newSecret();
  db.insert(organizers)
    .values({
      id, profileName, ufvk: NO_UFVK, birthday: 0, zecdWallet: walletName(id), adminTokenHash: hashToken(adminToken), createdAt: opts.now ?? Date.now(),
    })
    .run();
  return { id, adminToken };
}

/** Sign in with zcash.me: find the organizer by `sub` or create one. The caller opens a session (#64). */
export function upsertZcashMeOrganizer(
  db: DB,
  profile: { sub: string; name?: string | null; username?: string | null },
  opts: { now?: number } = {},
) {
  const display = (profile.name || profile.username || "").trim().slice(0, NAME_MAX) || "Zcash organizer";
  // zcash.me profile URL format is not documented; keep null rather than guess a link.
  const profileUrl = null;
  const existing = db.select().from(organizers).where(eq(organizers.zcashmeSub, profile.sub)).get();
  if (existing) {
    db.update(organizers).set({ profileName: display, profileUrl }).where(eq(organizers.id, existing.id)).run();
    return { id: existing.id, created: false };
  }
  const id = newId();
  db.insert(organizers)
    .values({
      id, zcashmeSub: profile.sub, profileName: display, profileUrl, ufvk: NO_UFVK, birthday: 0,
      zecdWallet: walletName(id), createdAt: opts.now ?? Date.now(),
    })
    .run();
  return { id, created: true };
}

/** The address the strict binding checks: the zcash.me address if it is a testnet one, else the pasted one. */
export function bindingAddress(org: OrgRow, pasted: unknown): string | null {
  if (pasted !== undefined && pasted !== null && pasted !== "") return validateBindingAddress(pasted);
  if (org.zcashmeSub && /^(utest1|ztestsapling1)/i.test(org.zcashmeSub)) return org.zcashmeSub;
  return null;
}

/** Pause between binding retries; tests set it to 0. */
export const bindingRetry = { attempts: 5, delayMs: 1000 };

async function checkBinding(zecd: ZecdLike, wallet: string, address: string | null): Promise<boolean> {
  if (!address) return false;
  // Right after createwallet the fleet wallet can still be loading and z_validateaddress errors for a moment
  // (seen on a live testnet node), so errors are retried. A definite answer is returned as is.
  for (let i = 0; i < bindingRetry.attempts; i++) {
    try {
      return await zecd.isMine(wallet, address);
    } catch {
      if (i < bindingRetry.attempts - 1) await new Promise((r) => setTimeout(r, bindingRetry.delayMs));
    }
  }
  return false; // still failing: no badge; the organizer can re-check from the wallet page
}

/** Register the organizer's UFVK in the zecd fleet (once) and run the strict binding. */
export async function registerWallet(
  db: DB,
  zecd: ZecdLike,
  org: OrgRow,
  input: { ufvk: unknown; birthday: unknown; address?: unknown },
): Promise<OrganizerView> {
  if (org.ufvk !== NO_UFVK) throw new OnboardingError("wallet_exists", 409);
  const ufvk = validateUfvk(input.ufvk);
  const address = bindingAddress(org, input.address);
  let tip: number | null = null;
  try {
    tip = await zecd.blockCount();
  } catch {
    throw new OnboardingError("zecd_unavailable", 503);
  }
  const birthday = validateBirthday(input.birthday ?? tip - 1000, tip);

  // One UFVK per organizer: refuse a key another organizer already registered.
  const dup = db.select({ id: organizers.id }).from(organizers)
    .where(and(eq(organizers.ufvk, ufvk), ne(organizers.id, org.id))).get();
  if (dup) throw new OnboardingError("wallet_exists", 409);

  const wallet = walletName(org.id);
  const existing = await zecd.listWallets().catch(() => [] as string[]);
  if (!existing.includes(wallet)) {
    try {
      await zecd.createWallet(wallet, ufvk, birthday);
    } catch {
      // zecd's message may echo the key: never forward it.
      throw new OnboardingError("zecd_rejected", 400);
    }
  }
  const verified = await checkBinding(zecd, wallet, address);
  db.update(organizers)
    .set({ ufvk, birthday, zecdWallet: wallet, addressVerified: verified })
    .where(eq(organizers.id, org.id))
    .run();
  return organizerView({ ...org, ufvk, birthday, zecdWallet: wallet, addressVerified: verified });
}

/** Re-run the strict binding with another address (or the zcash.me one). */
export async function recheckBinding(db: DB, zecd: ZecdLike, org: OrgRow, pasted: unknown): Promise<OrganizerView> {
  if (org.ufvk === NO_UFVK) throw new OnboardingError("no_wallet", 409);
  const address = bindingAddress(org, pasted);
  if (!address) throw new OnboardingError("bad_address");
  const verified = await checkBinding(zecd, org.zecdWallet, address);
  db.update(organizers).set({ addressVerified: verified }).where(eq(organizers.id, org.id)).run();
  return organizerView({ ...org, addressVerified: verified });
}
