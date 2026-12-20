// /login/link#k=<token> — organizer sign-in by private link (#64). The token stays in the fragment (never sent in a
// request line, never in server logs); the page asks before signing in, so a link alone cannot switch someone's session.
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LinkSignIn } from "./LinkSignIn";

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function LinkSignInPage() {
  const t = await getTranslations("onboarding.link");
  return (
    <main className="zp-narrow flex flex-col gap-6 pt-6 pb-16 lg:pt-12">
      <h1 className="text-display-md text-balance">{t("title")}</h1>
      <LinkSignIn />
    </main>
  );
}
