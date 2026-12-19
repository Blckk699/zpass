import type { Metadata, Viewport } from "next";
import { getTranslations } from "next-intl/server";
import { Checker } from "./Checker";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("event");
  return { title: t("checker.title"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FCFCFA" },
    { media: "(prefers-color-scheme: dark)", color: "#0F0F0E" },
  ],
};

// /check/<offerId>#t=<checkerToken>: the door screen. The token stays in the URL fragment (never sent to the
// server in a URL, never in logs or Referer); the client sends it in POST bodies only.
export default async function CheckPage({ params }: PageProps<"/check/[offerId]">) {
  const { offerId } = await params;
  return <Checker offerId={offerId} />;
}
