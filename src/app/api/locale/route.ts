import { guardWrite } from "@/lib/http-guard";
import { NextResponse } from "next/server";
import { LOCALE_COOKIE, isLocale } from "@/i18n/locales";
import { readJsonBody } from "@/lib/body";

export async function POST(req: Request) {
  const blocked = guardWrite(req);
  if (blocked) return blocked;
  const body = (await readJsonBody(req).catch(() => null)) as { locale?: unknown } | null;
  if (!isLocale(body?.locale)) return NextResponse.json({ error: "bad_locale" }, { status: 400 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(LOCALE_COOKIE, body.locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return res;
}
