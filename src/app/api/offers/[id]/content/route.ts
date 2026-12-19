// GET /api/offers/:id/content → the course file as an attachment, only with a live access session.
// 403 without one. Page and link courses have no file here (404); their content is on /course/<id>.
import fs from "node:fs";
import { Readable } from "node:stream";
import { cookies } from "next/headers";
import { ACCESS_COOKIE } from "@/lib/challenges";
import { contentDisposition, contentTypeFor, getCourseContent, getCourseMeta, resolveStoredFile } from "@/app/course/_lib/content";

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET(_req: Request, ctx: RouteContext<"/api/offers/[id]/content">) {
  const { id } = await ctx.params;
  if (!getCourseMeta(id)) return Response.json({ error: "not_found" }, { status: 404, headers: NO_STORE });
  const content = getCourseContent(id, (await cookies()).get(ACCESS_COOKIE)?.value);
  if (!content) return Response.json({ error: "forbidden" }, { status: 403, headers: NO_STORE });
  if (content.kind !== "file") return Response.json({ error: "no_file" }, { status: 404, headers: NO_STORE });

  const full = resolveStoredFile(content.storedName);
  const stat = full ? await fs.promises.stat(full).catch(() => null) : null;
  if (!full || !stat?.isFile()) return Response.json({ error: "file_missing" }, { status: 404, headers: NO_STORE });

  const body = Readable.toWeb(fs.createReadStream(full)) as ReadableStream<Uint8Array>;
  return new Response(body, {
    headers: {
      ...NO_STORE,
      "Content-Type": contentTypeFor(content.fileName),
      "Content-Length": String(stat.size),
      "Content-Disposition": contentDisposition(content.fileName),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'",
    },
  });
}
