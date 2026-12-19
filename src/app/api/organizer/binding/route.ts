// POST /api/organizer/binding { address? } — re-run the strict binding z_validateaddress(address).ismine (ticket #10).
import { getDb } from "@/db";
import { getOrganizer } from "@/lib/session";
import { Zecd } from "@/lib/zecd";
import { recheckBinding } from "../organizer";
import { errorResponse, noStore, readJson } from "../http";

export async function POST(req: Request) {
  const org = await getOrganizer();
  if (!org) return Response.json({ error: "unauthorized" }, { status: 401, headers: noStore });
  try {
    const body = await readJson(req);
    return Response.json(await recheckBinding(getDb(), new Zecd(), org, body.address), { headers: noStore });
  } catch (e) {
    return errorResponse(e, "recheckBinding");
  }
}
