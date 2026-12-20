import { getTranslations } from "next-intl/server";
import { OverlayClient } from "./OverlayClient";

// OBS browser source for stream donations (#36): /overlay#t=<overlay token>. Transparent page, big alerts, no chrome.
// The token is in the fragment, so it never reaches the server in the page request or its logs.
export async function generateMetadata() {
  const t = await getTranslations("stream");
  return { title: t("overlay.title"), robots: { index: false, follow: false } };
}

export default function OverlayPage() {
  return <OverlayClient />;
}
