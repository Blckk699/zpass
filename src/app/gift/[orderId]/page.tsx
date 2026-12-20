import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { giftMeta } from "../_lib/meta";
import { GiftClaim } from "../_components/GiftClaim";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("gift.claim");
  // Generic title on purpose: link previews in messengers must not reveal what the gift is.
  return { title: t("metaTitle"), robots: { index: false }, referrer: "no-referrer" };
}

// Recipient's page (#42): the gift card and "Accept". The key and greeting arrive in the URL fragment only.
export default async function GiftPage({ params }: PageProps<"/gift/[orderId]">) {
  const { orderId } = await params;
  return <GiftClaim orderId={orderId} meta={await giftMeta(orderId)} />;
}
