// POST /dashboard/new/course/upload (raw file body, X-File-Name) → { uploadId } (#63).
// The file is streamed to disk and counted as it arrives; the course form then sends the uploadId.
import { getOrganizer } from "@/lib/session";
import { receiveUpload } from "@/app/course/_lib/upload";

const bad = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin && new URL(origin).host !== req.headers.get("host"))
    return bad("forbidden", 403);
  const org = await getOrganizer();
  if (!org) return bad("unauthorized", 401);

  let fileName = "file";
  try {
    fileName = decodeURIComponent(req.headers.get("x-file-name") ?? "file").slice(0, 400);
  } catch {
    /* keep the default name */
  }
  const r = await receiveUpload(req.body, {
    organizerId: org.id,
    fileName,
    declaredSize: Number(req.headers.get("content-length") ?? 0),
  });
  if (!r.ok) return bad(r.error, r.error === "file_too_large" || r.error === "quota_exceeded" ? 413 : 400);
  return Response.json({ uploadId: r.uploadId }, { status: 201 });
}
