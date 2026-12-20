// GET /api/paywall/:id/media → the paid video, audio or image for the in-page reader (#43), inline and seekable.
// Same gate as the course download (live access session for a paid order of this offer); 403 without one.
// Only formats from `mediaFor` are served inline; anything else (pdf, svg, html…) stays the course download.
import fs from "node:fs";
import { Readable } from "node:stream";
import { cookies } from "next/headers";
import { ACCESS_COOKIE } from "@/lib/challenges";
import { getCourseContent, getCourseMeta, resolveStoredFile } from "@/app/course/_lib/content";
import { mediaFor, parseRange } from "@/app/r/_lib/paywall";

const NO_STORE = { "Cache-Control": "private, no-store" };
const err = (error: string, status: number) => Response.json({ error }, { status, headers: NO_STORE });

export async function GET(req: Request, ctx: RouteContext<"/api/paywall/[id]/media">) {
  const { id } = await ctx.params;
  if (!getCourseMeta(id)) return err("not_found", 404);
  const content = getCourseContent(id, (await cookies()).get(ACCESS_COOKIE)?.value);
  if (!content) return err("forbidden", 403);
  if (content.kind !== "file") return err("no_file", 404);
  const media = mediaFor(content.fileName);
  if (!media) return err("not_inline", 415);

  const full = resolveStoredFile(content.storedName);
  const stat = full ? await fs.promises.stat(full).catch(() => null) : null;
  if (!full || !stat?.isFile()) return err("file_missing", 404);

  const headers: Record<string, string> = {
    ...NO_STORE,
    "Content-Type": media.type,
    "Content-Disposition": "inline",
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "sandbox; default-src 'none'",
    "Cross-Origin-Resource-Policy": "same-origin",
  };
  const range = parseRange(req.headers.get("range"), stat.size);
  if (range === "invalid") return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${stat.size}` } });
  const { start, end } = range === "none" ? { start: 0, end: stat.size - 1 } : range;
  const body = Readable.toWeb(fs.createReadStream(full, { start, end })) as ReadableStream<Uint8Array>;
  return new Response(body, {
    status: range === "none" ? 200 : 206,
    headers: {
      ...headers,
      "Content-Length": String(end - start + 1),
      ...(range === "none" ? {} : { "Content-Range": `bytes ${start}-${end}/${stat.size}` }),
    },
  });
}
