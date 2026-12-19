// Course content (ticket #7, spec §6.7). Server-only.
// Validation of new course offers, safe storage of uploaded files, and the access gate for content.
import fs from "node:fs";
import path from "node:path";
import { and, eq, gt } from "drizzle-orm";
import { getDb, schema, type DB } from "../../../db";
import type { ContentKind } from "../../../db/schema";
import { hasAccess } from "../../../lib/challenges";
import { fingerprint } from "../../../lib/protocol";
import { newId, randomHex, slugify } from "../../../lib/ids";

export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_TITLE = 200;
export const MAX_DESCRIPTION = 5_000;
export const MAX_CONTENT_MD = 200_000;
export const MAX_URL = 2_048;
export const MAX_PRICE_KZT = 10_000_000;

export const CONTENT_KINDS: readonly ContentKind[] = ["page", "file", "link"];

export function filesDir(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.env.ZPASS_FILES_DIR ?? "./data/files");
}

/** Accepts only absolute http(s) URLs without credentials. Returns the normalized URL or null. */
export function validateUrl(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const s = input.trim();
  if (!s || s.length > MAX_URL) return null;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  if (!u.hostname || u.username || u.password) return null;
  return u.toString();
}

/** Original file name, cleaned for storage and the Content-Disposition header. */
export function cleanFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[\u0000-\u001f\u007f"]/g, "").trim().slice(0, 200);
  return cleaned && cleaned !== "." && cleaned !== ".." ? cleaned : "file";
}

export type FileCheck = { ok: true } | { ok: false; error: "file_missing" | "file_too_large" };

export function checkFile(size: number | undefined | null): FileCheck {
  if (!size || size <= 0) return { ok: false, error: "file_missing" };
  if (size > MAX_FILE_BYTES) return { ok: false, error: "file_too_large" };
  return { ok: true };
}

const STORED_NAME = /^[0-9a-f]{32}$/;

/**
 * Absolute path of a stored file, or null if the stored name is not one we generated.
 * Stored names are 32 hex chars, so `..`, slashes and absolute paths can never escape the files dir.
 */
export function resolveStoredFile(storedName: string | null | undefined, dir = filesDir()): string | null {
  if (!storedName || !STORED_NAME.test(storedName)) return null;
  const root = path.resolve(/*turbopackIgnore: true*/ dir);
  const full = path.resolve(/*turbopackIgnore: true*/ root, storedName);
  if (path.dirname(full) !== root) return null;
  return full;
}

/** Writes bytes under a fresh random name. Returns that name (what goes into contentFilePath). */
export async function storeFile(data: ArrayBuffer | Uint8Array, dir = filesDir()): Promise<string> {
  await fs.promises.mkdir(dir, { recursive: true });
  const name = randomHex(16);
  const full = resolveStoredFile(name, dir)!;
  await fs.promises.writeFile(full, data instanceof Uint8Array ? data : new Uint8Array(data), { flag: "wx", mode: 0o600 });
  return name;
}

const TYPES: Record<string, string> = {
  pdf: "application/pdf",
  zip: "application/zip",
  epub: "application/epub+zip",
  txt: "text/plain; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  json: "application/json",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  mp4: "video/mp4",
  webm: "video/webm",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

/** Content type from the original extension. Unknown (incl. html/svg) → octet-stream. */
export function contentTypeFor(fileName: string): string {
  const ext = fileName.toLowerCase().match(/\.([a-z0-9]{1,8})$/)?.[1];
  return (ext && TYPES[ext]) || "application/octet-stream";
}

/** RFC 6266 attachment header with an ASCII fallback and the UTF-8 name. */
export function contentDisposition(fileName: string): string {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

export interface CourseInput {
  title: string;
  description: string;
  priceKzt: number;
  kind: ContentKind;
  contentMd?: string;
  url?: string;
}

export type CourseInputError =
  | "title_required"
  | "title_too_long"
  | "description_too_long"
  | "bad_price"
  | "bad_kind"
  | "content_required"
  | "content_too_long"
  | "bad_url";

/** Validates the text fields of the new-course form (the file itself is checked with checkFile). */
export function validateCourseFields(f: {
  title?: unknown;
  description?: unknown;
  price?: unknown;
  kind?: unknown;
  contentMd?: unknown;
  url?: unknown;
}): { ok: true; value: CourseInput } | { ok: false; error: CourseInputError } {
  const title = typeof f.title === "string" ? f.title.trim() : "";
  if (!title) return { ok: false, error: "title_required" };
  if (title.length > MAX_TITLE) return { ok: false, error: "title_too_long" };
  const description = typeof f.description === "string" ? f.description.trim() : "";
  if (description.length > MAX_DESCRIPTION) return { ok: false, error: "description_too_long" };
  const priceStr = typeof f.price === "string" ? f.price.trim() : typeof f.price === "number" ? String(f.price) : "";
  if (!/^\d{1,9}$/.test(priceStr)) return { ok: false, error: "bad_price" };
  const priceKzt = Number(priceStr);
  if (priceKzt < 1 || priceKzt > MAX_PRICE_KZT) return { ok: false, error: "bad_price" };
  const kind = f.kind;
  if (typeof kind !== "string" || !(CONTENT_KINDS as readonly string[]).includes(kind)) return { ok: false, error: "bad_kind" };
  const value: CourseInput = { title, description, priceKzt, kind: kind as ContentKind };
  if (kind === "page") {
    const md = typeof f.contentMd === "string" ? f.contentMd.replace(/\r\n/g, "\n").trim() : "";
    if (!md) return { ok: false, error: "content_required" };
    if (md.length > MAX_CONTENT_MD) return { ok: false, error: "content_too_long" };
    value.contentMd = md;
  } else if (kind === "link") {
    const url = validateUrl(f.url);
    if (!url) return { ok: false, error: "bad_url" };
    value.url = url;
  }
  return { ok: true, value };
}

/** Inserts the course offer. For `file`, pass the already stored name and the original name. */
export function insertCourse(
  organizerId: string,
  input: CourseInput,
  file: { storedName: string; originalName: string } | null,
  opts: { db?: DB; now?: number } = {},
): { id: string; slug: string } {
  const db = opts.db ?? getDb();
  const id = newId();
  const slug = slugify(input.title);
  db.insert(schema.offers)
    .values({
      id,
      organizerId,
      type: "course",
      slug,
      title: input.title,
      descriptionMd: input.description,
      priceKzt: input.priceKzt,
      contentKind: input.kind,
      contentMd: input.kind === "page" ? input.contentMd : null,
      contentFilePath: input.kind === "file" && file ? file.storedName : null,
      contentFileName: input.kind === "file" && file ? cleanFileName(file.originalName) : null,
      contentUrl: input.kind === "link" ? input.url : null,
      createdAt: opts.now ?? Date.now(),
    })
    .run();
  return { id, slug };
}

export interface CourseMeta {
  id: string;
  slug: string;
  title: string;
  kind: ContentKind | null;
}

export type CourseContent =
  | { kind: "page"; markdown: string }
  | { kind: "file"; fileName: string; storedName: string }
  | { kind: "link"; url: string }
  | { kind: "none" };

/** Public metadata of a course offer (no content). Null if not a course. */
export function getCourseMeta(offerId: string, opts: { db?: DB } = {}): CourseMeta | null {
  const db = opts.db ?? getDb();
  const o = db
    .select({ id: schema.offers.id, slug: schema.offers.slug, title: schema.offers.title, type: schema.offers.type, kind: schema.offers.contentKind })
    .from(schema.offers)
    .where(eq(schema.offers.id, offerId))
    .get();
  if (!o || o.type !== "course") return null;
  return { id: o.id, slug: o.slug, title: o.title, kind: o.kind };
}

/**
 * The gate: course content only for a live access session (cookie token) of a paid order of this offer.
 * Returns null without access. Never call content loaders around this.
 */
export function getCourseContent(
  offerId: string,
  token: string | null | undefined,
  opts: { db?: DB; now?: number } = {},
): CourseContent | null {
  const db = opts.db ?? getDb();
  if (!hasAccess(offerId, token, opts)) return null;
  const o = db.select().from(schema.offers).where(eq(schema.offers.id, offerId)).get();
  if (!o || o.type !== "course") return null;
  if (o.contentKind === "page" && o.contentMd) return { kind: "page", markdown: o.contentMd };
  if (o.contentKind === "file" && o.contentFilePath)
    return { kind: "file", storedName: o.contentFilePath, fileName: cleanFileName(o.contentFileName ?? "file") };
  if (o.contentKind === "link") {
    const url = validateUrl(o.contentUrl);
    if (url) return { kind: "link", url };
  }
  return { kind: "none" };
}

/**
 * What the unlocked course page shows about the session: until when it is open and the pass number that opened it.
 * Null without a live session for this offer (same rule as `hasAccess`).
 */
export function getAccessInfo(
  offerId: string,
  token: string | null | undefined,
  opts: { db?: DB; now?: number } = {},
): { expiresAt: number; fingerprint: string } | null {
  if (!token || typeof token !== "string") return null;
  const db = opts.db ?? getDb();
  if (!hasAccess(offerId, token, opts)) return null;
  const row = db
    .select({ expiresAt: schema.accessSessions.expiresAt, pubkey: schema.orders.pubkey })
    .from(schema.accessSessions)
    .innerJoin(schema.orders, eq(schema.orders.id, schema.accessSessions.orderId))
    .where(and(eq(schema.accessSessions.token, token), eq(schema.orders.offerId, offerId), gt(schema.accessSessions.expiresAt, opts.now ?? Date.now())))
    .get();
  return row ? { expiresAt: row.expiresAt, fingerprint: fingerprint(row.pubkey) } : null;
}
