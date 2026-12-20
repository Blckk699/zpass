"use client";
// Browser-side pass storage (IndexedDB). The secret key never leaves the browser except inside the
// user's own backup link fragment (#k=…), which browsers do not send to the server.
// Contract shared by tickets #2 (saves a pass when buying), #3 (pass pages, backup/import), #4 (signing).

export interface StoredPass {
  orderId: string;
  offerId: string;
  offerTitle?: string;
  /** Bought as a gift (#42): /pay shows the gift-card step instead of the backup step. */
  gift?: boolean;
  secretHex: string;
  pubkeyHex: string;
  createdAt: number;
}

const DB_NAME = "zpass";
const STORE = "passes";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const store = req.result.createObjectStore(STORE, { keyPath: "orderId" });
      store.createIndex("offerId", "offerId");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function savePass(pass: StoredPass): Promise<IDBValidKey> {
  return tx("readwrite", (s) => s.put(pass));
}

export function getPass(orderId: string): Promise<StoredPass | undefined> {
  return tx("readonly", (s) => s.get(orderId));
}

export function listPasses(): Promise<StoredPass[]> {
  return tx("readonly", (s) => s.getAll());
}

export function getPassesForOffer(offerId: string): Promise<StoredPass[]> {
  return tx("readonly", (s) => s.index("offerId").getAll(offerId));
}

export function deletePass(orderId: string): Promise<undefined> {
  return tx("readwrite", (s) => s.delete(orderId));
}
