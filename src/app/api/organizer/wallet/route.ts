// POST /api/organizer/wallet { ufvk, birthday?, address? } — register the organizer's watch-only wallet in the
// zecd fleet and run the strict binding (ticket #10). The UFVK is stored server-side and never returned.
import { guardWrite } from "@/lib/http-guard";
import { getDb } from "@/db";
import { getOrganizer } from "@/lib/session";
import { Zecd } from "@/lib/zecd";
import { registerWallet } from "../organizer";
import { errorResponse, limited, noStore, readJson } from "../http";

export async function POST(req: Request) {
  const blocked = guardWrite(req);
  if (blocked) return blocked;
  const org = await getOrganizer();
  if (!org) return Response.json({ error: "unauthorized" }, { status: 401, headers: noStore });
  const rl = limited(req);
  if (rl) return rl;
  try {
    const body = await readJson(req);
    const view = await registerWallet(getDb(), new Zecd(), org, { ufvk: body.ufvk, birthday: body.birthday, address: body.address });
    return Response.json(view, { headers: noStore });
  } catch (e) {
    return errorResponse(e, "registerWallet");
  }
}
