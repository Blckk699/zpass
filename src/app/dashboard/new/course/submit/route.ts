// POST /dashboard/new/course/submit (multipart, no file) → { id, slug }. Creates a course offer for the logged-in
// organizer. A file course sends `uploadId` from POST /dashboard/new/course/upload, which streams the file (#63).
import fs from "node:fs";
import { getOrganizer } from "@/lib/session";
import { insertCourse, resolveStoredFile, validateCourseFields } from "@/app/course/_lib/content";
import { takeUpload } from "@/app/course/_lib/upload";

/** Text fields only: up to 200 000 characters of markdown plus the rest (#63). */
export const SUBMIT_MAX_BYTES = 1024 * 1024;

const bad = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  // Same-origin only (the organizer cookie is SameSite=Lax; this is a second line).
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin && new URL(origin).host !== req.headers.get("host"))
    return bad("forbidden", 403);
  const org = await getOrganizer();
  if (!org) return bad("unauthorized", 401);

  const len = Number(req.headers.get("content-length") ?? 0);
  if (!(len > 0) || len > SUBMIT_MAX_BYTES) return bad(len > 0 ? "content_too_long" : "bad_request", len > 0 ? 413 : 400);

  const fd = await req.formData().catch(() => null);
  if (!fd) return bad("bad_request");
  const str = (k: string) => {
    const v = fd.get(k);
    return typeof v === "string" ? v : undefined;
  };
  const v = validateCourseFields({
    title: str("title"),
    description: str("description"),
    price: str("price"),
    kind: str("kind"),
    contentMd: str("contentMd"),
    url: str("url"),
  });
  if (!v.ok) return bad(v.error);

  let file: { storedName: string; originalName: string } | null = null;
  if (v.value.kind === "file") {
    file = takeUpload(str("uploadId"), org.id);
    if (!file) return bad("file_missing");
  }

  try {
    const r = insertCourse(org.id, v.value, file);
    return Response.json(r);
  } catch {
    if (file) await fs.promises.unlink(resolveStoredFile(file.storedName)!).catch(() => {});
    return bad("internal", 500);
  }
}
