// Course file uploads, streamed to disk (#63). Server-only.
// Step 1: POST /dashboard/new/course/upload with the raw file as the body → { uploadId }. The bytes go straight to
// a file under a random name, counted as they arrive, so a 50 MB upload never sits in memory and a lying
// Content-Length cannot exceed the cap. Step 2: the course form is submitted with that uploadId.
// Each organizer has a storage quota over its course files plus uploads not yet attached to a course.
import fs from "node:fs";
import path from "node:path";
import { and, eq, isNotNull } from "drizzle-orm";
import { getDb, schema, type DB } from "../../../db";
import { randomHex } from "../../../lib/ids";
import { MAX_FILE_BYTES, filesDir, resolveStoredFile } from "./content";

/** Per-organizer storage for course files. ZPASS_ORG_QUOTA_MB overrides the default 500 MB. */
export function orgQuotaBytes(env: NodeJS.ProcessEnv = process.env): number {
  const mb = Number(env.ZPASS_ORG_QUOTA_MB);
  return (Number.isFinite(mb) && mb > 0 ? mb : 500) * 1024 * 1024;
}

/** An upload must be attached to a course within this time; later the file is swept as an orphan. */
export const UPLOAD_TTL_MS = 60 * 60 * 1000;

interface Pending {
  organizerId: string;
  originalName: string;
  size: number;
  at: number;
}

const g = globalThis as unknown as { __zpassUploads?: Map<string, Pending> };
const pending = (g.__zpassUploads ??= new Map());

export type UploadError = "file_missing" | "file_too_large" | "quota_exceeded" | "upload_failed";
export type UploadResult = { ok: true; uploadId: string; size: number } | { ok: false; error: UploadError };

function fileSize(storedName: string, dir: string): number {
  const full = resolveStoredFile(storedName, dir);
  if (!full) return 0;
  try {
    return fs.statSync(full).size;
  } catch {
    return 0;
  }
}

/** Bytes an organizer holds: files of its courses plus its uploads still waiting for a course. */
export function usedBytes(organizerId: string, opts: { db?: DB; dir?: string; now?: number } = {}): number {
  const db = opts.db ?? getDb();
  const dir = opts.dir ?? filesDir();
  const now = opts.now ?? Date.now();
  const rows = db
    .select({ name: schema.offers.contentFilePath })
    .from(schema.offers)
    .where(and(eq(schema.offers.organizerId, organizerId), isNotNull(schema.offers.contentFilePath)))
    .all();
  let total = rows.reduce((s, r) => s + fileSize(r.name!, dir), 0);
  for (const [, p] of pending) if (p.organizerId === organizerId && now - p.at < UPLOAD_TTL_MS) total += p.size;
  return total;
}

/**
 * Streams `body` into a new file. `declaredSize` (Content-Length) is checked first; the real byte count is checked
 * as the bytes arrive, and the file is removed on any failure.
 */
export async function receiveUpload(
  body: ReadableStream<Uint8Array> | null,
  input: { organizerId: string; fileName: string; declaredSize: number },
  opts: { db?: DB; dir?: string; now?: number; quotaBytes?: number } = {},
): Promise<UploadResult> {
  const dir = opts.dir ?? filesDir();
  const now = opts.now ?? Date.now();
  if (!body || !(input.declaredSize > 0)) return { ok: false, error: "file_missing" };
  if (input.declaredSize > MAX_FILE_BYTES) return { ok: false, error: "file_too_large" };
  const room = (opts.quotaBytes ?? orgQuotaBytes()) - usedBytes(input.organizerId, { db: opts.db, dir, now });
  if (input.declaredSize > room) return { ok: false, error: "quota_exceeded" };
  const limit = Math.min(MAX_FILE_BYTES, room);

  await fs.promises.mkdir(dir, { recursive: true });
  const name = randomHex(16);
  const full = resolveStoredFile(name, dir)!;
  const fh = await fs.promises.open(full, "wx", 0o600);
  let size = 0;
  let error: UploadError | null = null;
  const reader = body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        error = size > MAX_FILE_BYTES ? "file_too_large" : "quota_exceeded";
        await reader.cancel().catch(() => {});
        break;
      }
      await fh.write(value);
    }
  } catch {
    error = "upload_failed";
  } finally {
    await fh.close().catch(() => {});
  }
  if (!error && size === 0) error = "file_missing";
  if (error) {
    await fs.promises.unlink(full).catch(() => {});
    return { ok: false, error };
  }
  pending.set(name, { organizerId: input.organizerId, originalName: input.fileName, size, at: now });
  return { ok: true, uploadId: name, size };
}

/** Claims an upload for a new course: only its organizer, only once, only within UPLOAD_TTL_MS. */
export function takeUpload(uploadId: unknown, organizerId: string, now = Date.now()): { storedName: string; originalName: string } | null {
  if (typeof uploadId !== "string") return null;
  const p = pending.get(uploadId);
  if (!p || p.organizerId !== organizerId || now - p.at >= UPLOAD_TTL_MS) return null;
  pending.delete(uploadId);
  return { storedName: uploadId, originalName: p.originalName };
}

/**
 * Removes stored files no course points to and older than UPLOAD_TTL_MS: uploads never attached, or files of
 * failed course inserts. Run by the worker. Returns how many files were removed.
 */
export function sweepOrphanFiles(opts: { db?: DB; dir?: string; now?: number } = {}): number {
  const db = opts.db ?? getDb();
  const dir = opts.dir ?? filesDir();
  const now = opts.now ?? Date.now();
  let names: string[];
  try {
    names = fs.readdirSync(dir);
  } catch {
    return 0;
  }
  const used = new Set(
    db
      .select({ name: schema.offers.contentFilePath })
      .from(schema.offers)
      .where(isNotNull(schema.offers.contentFilePath))
      .all()
      .map((r) => r.name),
  );
  let removed = 0;
  for (const n of names) {
    const full = resolveStoredFile(n, dir);
    if (!full || used.has(n)) continue;
    try {
      if (now - fs.statSync(full).mtimeMs < UPLOAD_TTL_MS) continue;
      fs.unlinkSync(full);
      removed++;
    } catch {
      /* gone already */
    }
  }
  return removed;
}

export const _test = { pending, dirOf: (dir: string) => path.resolve(dir) };
