// next-intl request config (no i18n routing): locale from cookie, else Accept-Language, else English.
// Messages are namespaced per area; see CONTRIBUTING.md for who owns which namespace.
import fs from "node:fs";
import path from "node:path";
import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALES, isLocale, type Locale } from "./locales";

async function resolveLocale(): Promise<Locale> {
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  const accept = (await headers()).get("accept-language") ?? "";
  for (const part of accept.split(",")) {
    const tag = part.split(";")[0].trim().toLowerCase().slice(0, 2);
    if (tag === "kk") return "kk";
    if ((LOCALES as readonly string[]).includes(tag)) return tag as Locale;
  }
  return DEFAULT_LOCALE;
}

// One file per namespace: messages/<locale>/<namespace>.json. Each ticket owns its own namespace files,
// so parallel work never edits the same JSON. Missing namespaces fall back to English.
async function loadMessages(locale: Locale): Promise<Record<string, unknown>> {
  const dir = path.join(process.cwd(), "messages");
  const out: Record<string, unknown> = {};
  for (const loc of locale === "en" ? ["en"] : ["en", locale]) {
    const d = path.join(dir, loc);
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (!f.endsWith(".json")) continue;
      const ns = f.slice(0, -5);
      const data = JSON.parse(fs.readFileSync(path.join(d, f), "utf8"));
      out[ns] = { ...(out[ns] as object | undefined), ...data };
    }
  }
  return out;
}

export default getRequestConfig(async () => {
  const locale = await resolveLocale();
  return { locale, messages: await loadMessages(locale) };
});
