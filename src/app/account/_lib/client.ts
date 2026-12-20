"use client";
// Browser side of accounts (#37): derive keys, talk to /api/account/**, and keep this browser's pass store and the
// encrypted vault in step. The vault key is kept in IndexedDB as a non-extractable CryptoKey: scripts can use it to
// encrypt/decrypt while signed in, but cannot read its bytes. Logout deletes it.
import { deletePass, getPass, listPasses, savePass, type StoredPass } from "@/lib/pass-store";
import {
  decryptVault,
  derivePasswordKeys,
  deriveSeedKeys,
  encryptVault,
  importVaultKey,
  mergeEntries,
  toHex,
  unwrapMaster,
  vaultKeyBytes,
  wrapMaster,
  type VaultEntry,
} from "./crypto";

// ---- local state (IndexedDB "zpass-account") ----

interface LocalState {
  id: "current";
  accountId: string;
  nickname: string;
  vaultKey: CryptoKey;
}

const DB_NAME = "zpass-account";
const STORE = "state";

function idb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function stateTx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await idb();
  return new Promise((resolve, reject) => {
    const r = fn(db.transaction(STORE, mode).objectStore(STORE));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export async function localState(): Promise<LocalState | null> {
  return ((await stateTx("readonly", (s) => s.get("current")).catch(() => undefined)) as LocalState | undefined) ?? null;
}

async function saveState(st: LocalState) {
  await stateTx("readwrite", (s) => s.put(st));
}

export async function forgetLocal() {
  await stateTx("readwrite", (s) => s.delete("current")).catch(() => undefined);
}

// ---- API ----

export class ApiError extends Error {
  constructor(public code: string, public status: number) {
    super(code);
  }
}

async function api<T>(path: string, method: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("network", 0);
  }
  const j = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(j.error ?? "internal", res.status);
  return j;
}

interface UnlockResponse {
  accountId: string;
  nickname: string;
  wrappedMaster: string;
  vault: string | null;
  vaultVersion: number;
}

async function unlockWith(u: UnlockResponse, master: Uint8Array) {
  const vaultKey = await importVaultKey(vaultKeyBytes(master));
  master.fill(0);
  await saveState({ id: "current", accountId: u.accountId, nickname: u.nickname, vaultKey });
}

// ---- flows ----

export type Progress = (p: number) => void;

export async function createAccount(nickname: string, password: string, entropy: Uint8Array, onProgress?: Progress) {
  const pk = await derivePasswordKeys(password, nickname, undefined, onProgress);
  const sk = deriveSeedKeys(entropy);
  const wrappedMaster = await wrapMaster(pk.wrapKey, sk.master, nickname);
  const u = await api<{ accountId: string; nickname: string }>("/api/account", "POST", {
    nickname,
    authKey: toHex(pk.authKey),
    recoveryAuth: toHex(sk.recoveryAuth),
    wrappedMaster,
  });
  await unlockWith({ ...u, wrappedMaster, vault: null, vaultVersion: 0 }, sk.master);
  return sync();
}

export async function signIn(nickname: string, password: string, onProgress?: Progress) {
  const pk = await derivePasswordKeys(password, nickname, undefined, onProgress);
  const u = await api<UnlockResponse>("/api/account/login", "POST", { nickname, authKey: toHex(pk.authKey) });
  let master: Uint8Array;
  try {
    master = await unwrapMaster(pk.wrapKey, u.wrappedMaster, u.nickname);
  } catch {
    throw new ApiError("unwrap_failed", 0);
  }
  await unlockWith(u, master);
  return sync();
}

export async function recoverAccount(nickname: string, entropy: Uint8Array, newPassword: string, onProgress?: Progress) {
  const sk = deriveSeedKeys(entropy);
  const pk = await derivePasswordKeys(newPassword, nickname, undefined, onProgress);
  const wrappedMaster = await wrapMaster(pk.wrapKey, sk.master, nickname);
  const u = await api<UnlockResponse>("/api/account/recover", "POST", {
    nickname,
    recoveryAuth: toHex(sk.recoveryAuth),
    authKey: toHex(pk.authKey),
    wrappedMaster,
  });
  await unlockWith(u, sk.master);
  return sync();
}

export async function signOut() {
  await api("/api/account/logout", "POST").catch(() => undefined);
  await forgetLocal();
}

export async function deleteAccount(password: string, onProgress?: Progress) {
  const st = await localState();
  if (!st) throw new ApiError("unauthorized", 401);
  const pk = await derivePasswordKeys(password, st.nickname, undefined, onProgress);
  await api("/api/account", "DELETE", { authKey: toHex(pk.authKey) });
  await forgetLocal();
}

export async function me(): Promise<{ nickname: string; vaultUpdatedAt: number | null } | null> {
  try {
    return await api("/api/account", "GET");
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      await forgetLocal(); // the server session is gone: the local key is useless without it
      return null;
    }
    throw e;
  }
}

// ---- sync ----

export interface SyncResult {
  passes: VaultEntry[];
  /** Passes copied from the vault into this browser. */
  restored: number;
  /** Passes from this browser added to the vault. */
  uploaded: number;
}

/** Gift passes belong to someone else once sent (#42), so they never enter the vault. */
const claimable = (p: StoredPass) => !p.gift;

/**
 * Two-way merge: vault → this browser (missing passes only, never overwriting a key already here) and this browser →
 * vault (new passes). Optimistic concurrency: on 409 another device wrote first, so fetch, merge again, retry.
 */
export async function sync(): Promise<SyncResult> {
  const st = await localState();
  if (!st) throw new ApiError("unauthorized", 401);
  for (let attempt = 0; attempt < 4; attempt++) {
    const remote = await api<{ vault: string | null; version: number }>("/api/account/vault", "GET");
    const inVault = await decryptVault(st.vaultKey, remote.vault, st.accountId);
    const local = (await listPasses().catch(() => [] as StoredPass[])).filter(claimable);

    let restored = 0;
    for (const e of inVault) {
      if (!(await getPass(e.orderId).catch(() => undefined))) {
        await savePass({ ...e });
        restored++;
      }
    }
    const { merged, added } = mergeEntries(inVault, local);
    if (added === 0) return { passes: merged, restored, uploaded: 0 };
    try {
      const sealed = await encryptVault(st.vaultKey, merged, st.accountId);
      await api("/api/account/vault", "PUT", { vault: sealed, baseVersion: remote.version });
      return { passes: merged, restored, uploaded: added };
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) continue;
      throw e;
    }
  }
  throw new ApiError("conflict", 409);
}

/** Removes a pass from the vault and from this browser (e.g. after giving it away). */
export async function removeFromVault(orderId: string): Promise<VaultEntry[]> {
  const st = await localState();
  if (!st) throw new ApiError("unauthorized", 401);
  for (let attempt = 0; attempt < 4; attempt++) {
    const remote = await api<{ vault: string | null; version: number }>("/api/account/vault", "GET");
    const left = (await decryptVault(st.vaultKey, remote.vault, st.accountId)).filter((e) => e.orderId !== orderId);
    try {
      await api("/api/account/vault", "PUT", { vault: await encryptVault(st.vaultKey, left, st.accountId), baseVersion: remote.version });
      await deletePass(orderId).catch(() => undefined);
      return left;
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) continue;
      throw e;
    }
  }
  throw new ApiError("conflict", 409);
}

// ---- history ----

export interface HistoryItem {
  orderId: string;
  status: string;
  amountKzt: number;
  createdAt: number;
  paidAt: number | null;
  offer: { title: string; type: string; slug: string; startsAt: number | null; validityDays: number | null };
  checkedInAt: number | null;
}

export async function loadHistory(passes: VaultEntry[]): Promise<HistoryItem[]> {
  const ids = passes.map((p) => p.orderId).slice(0, 200);
  if (!ids.length) return [];
  const r = await api<{ orders: HistoryItem[] }>("/api/account/history", "POST", { orderIds: ids });
  return r.orders.sort((a, b) => (b.paidAt ?? b.createdAt) - (a.paidAt ?? a.createdAt));
}
