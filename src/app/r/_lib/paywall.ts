// Pay-per-content paywall (ticket #43). Server-only.
// A paywall item is a course offer (#7: one page, file or link per payment) read in place at /r/<slug>:
// the public description is the teaser, the paid content opens right under it once the browser proves its pass.
// Same gate as courses (`getCourseContent` → `hasAccess`); nothing here widens who can read what.
import { and, count, desc, eq } from "drizzle-orm";
import { getDb, schema, type DB } from "../../../db";
import { getCourseContent, type CourseContent } from "../../course/_lib/content";

/** Files the reader shows in the page. Everything else (pdf, zip, docx…) stays a download, like on /course. */
export type MediaKind = "video" | "audio" | "image";

const MEDIA: Record<string, { kind: MediaKind; type: string }> = {
  mp4: { kind: "video", type: "video/mp4" },
  webm: { kind: "video", type: "video/webm" },
  mp3: { kind: "audio", type: "audio/mpeg" },
  m4a: { kind: "audio", type: "audio/mp4" },
  png: { kind: "image", type: "image/png" },
  jpg: { kind: "image", type: "image/jpeg" },
  jpeg: { kind: "image", type: "image/jpeg" },
  gif: { kind: "image", type: "image/gif" },
  webp: { kind: "image", type: "image/webp" },
};

/** Inline kind and content type by the original extension; null = not shown inline (svg, html, pdf…). */
export function mediaFor(fileName: string): { kind: MediaKind; type: string } | null {
  const ext = fileName.toLowerCase().match(/\.([a-z0-9]{1,8})$/)?.[1];
  return (ext && MEDIA[ext]) || null;
}

export interface ReaderItem {
  id: string;
  slug: string;
  title: string;
  teaser: string;
  priceKzt: number;
  orgName: string;
  verified: boolean;
}

/** Public part of a paywall item by slug. Null if there is no such offer or it is not a priced course. */
export function loadReaderItem(slug: string, opts: { db?: DB } = {}): ReaderItem | null {
  const db = opts.db ?? getDb();
  const row = db
    .select({
      id: schema.offers.id,
      slug: schema.offers.slug,
      type: schema.offers.type,
      title: schema.offers.title,
      teaser: schema.offers.descriptionMd,
      priceKzt: schema.offers.priceKzt,
      orgName: schema.organizers.profileName,
      verified: schema.organizers.addressVerified,
    })
    .from(schema.offers)
    .innerJoin(schema.organizers, eq(schema.organizers.id, schema.offers.organizerId))
    .where(eq(schema.offers.slug, slug))
    .get();
  if (!row || row.type !== "course" || row.priceKzt == null) return null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    teaser: row.teaser,
    priceKzt: row.priceKzt,
    orgName: row.orgName,
    verified: row.verified,
  };
}

export type ReaderContent =
  | Exclude<CourseContent, { kind: "file" }>
  | { kind: "file"; fileName: string; media: MediaKind | null };

/**
 * The paid part, only through the course gate (live access session of a paid order of this offer).
 * The stored file name never leaves the server: files are read through /api/paywall/<id>/media or the course download.
 */
export function readerContent(
  offerId: string,
  token: string | null | undefined,
  opts: { db?: DB; now?: number } = {},
): ReaderContent | null {
  const c = getCourseContent(offerId, token, opts);
  if (!c) return null;
  if (c.kind !== "file") return c;
  return { kind: "file", fileName: c.fileName, media: mediaFor(c.fileName)?.kind ?? null };
}

export interface OrganizerItem {
  id: string;
  slug: string;
  title: string;
  priceKzt: number | null;
  kind: string | null;
  paid: number;
}

/** The organizer's course offers (each one can be read as a paywall item) with paid order counts, newest first. */
export function organizerItems(organizerId: string, opts: { db?: DB } = {}): OrganizerItem[] {
  const db = opts.db ?? getDb();
  const offers = db
    .select({
      id: schema.offers.id,
      slug: schema.offers.slug,
      title: schema.offers.title,
      priceKzt: schema.offers.priceKzt,
      kind: schema.offers.contentKind,
    })
    .from(schema.offers)
    .where(and(eq(schema.offers.organizerId, organizerId), eq(schema.offers.type, "course")))
    .orderBy(desc(schema.offers.createdAt))
    .all();
  return offers.map((o) => {
    const r = db
      .select({ n: count() })
      .from(schema.orders)
      .where(and(eq(schema.orders.offerId, o.id), eq(schema.orders.status, "paid")))
      .get();
    return { ...o, paid: r?.n ?? 0 };
  });
}

const HTML_ESCAPE: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => HTML_ESCAPE[c]);

/**
 * A plain HTML link the author pastes on their own site or blog. No script, no tracking: it only opens the reader.
 * The slug goes through encodeURIComponent, the label is HTML-escaped.
 */
export function embedSnippet(origin: string, slug: string, label: string): string {
  const href = `${origin.replace(/\/+$/, "")}/r/${encodeURIComponent(slug)}`;
  return (
    `<a href="${esc(href)}" target="_blank" rel="noopener" ` +
    `style="display:inline-block;padding:12px 20px;border-radius:999px;background:#151514;color:#fff;` +
    `font:600 16px/1.2 system-ui,sans-serif;text-decoration:none">${esc(label)}</a>`
  );
}

/**
 * Parses a single `Range: bytes=…` header for a file of `size` bytes (video/audio seeking).
 * Returns the inclusive range, "none" without a header, or "invalid" (→ 416). Multi-range is treated as invalid.
 */
export function parseRange(header: string | null, size: number): { start: number; end: number } | "none" | "invalid" {
  if (!header) return "none";
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === "" && m[2] === "") || size <= 0) return "invalid";
  let start: number;
  let end: number;
  if (m[1] === "") {
    const suffix = Number(m[2]);
    if (suffix <= 0) return "invalid";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) return "invalid";
  return { start, end };
}
