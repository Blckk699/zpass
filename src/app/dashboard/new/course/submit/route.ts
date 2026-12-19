// POST /dashboard/new/course/submit (multipart) → { id, slug }. Creates a course offer for the logged-in organizer.
// A route handler (not a Server Action) so uploads up to 50 MB are not cut by the action body limit.
import fs from "node:fs";
import { getOrganizer } from "@/lib/session";
import {
  MAX_FILE_BYTES,
  checkFile,
  insertCourse,
  resolveStoredFile,
  storeFile,
  validateCourseFields,
} from "@/app/course/_lib/content";

const bad = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  // Same-origin only (the organizer cookie is SameSite=Lax; this is a second line).
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin && new URL(origin).host !== req.headers.get("host"))
    return bad("forbidden", 403);
  const org = await getOrganizer();
  if (!org) return bad("unauthorized", 401);

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_FILE_BYTES + 1024 * 1024) return bad("file_too_large", 413);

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
    const f = fd.get("file");
    const check = checkFile(f instanceof File ? f.size : 0);
    if (!check.ok) return bad(check.error, check.error === "file_too_large" ? 413 : 400);
    const upload = f as File;
    file = { storedName: await storeFile(await upload.arrayBuffer()), originalName: upload.name };
  }

  try {
    const r = insertCourse(org.id, v.value, file);
    return Response.json(r);
  } catch {
    if (file) await fs.promises.unlink(resolveStoredFile(file.storedName)!).catch(() => {});
    return bad("internal", 500);
  }
}
