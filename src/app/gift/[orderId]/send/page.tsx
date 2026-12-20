import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { giftMeta } from "../../_lib/meta";
import { GiftComposer } from "../../_components/GiftComposer";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("gift.send");
  return { title: t("metaTitle"), robots: { index: false } };
}

// Giver's page (#42): write a greeting, copy the claim link, then drop the pass from this browser.
export default async function GiftSendPage({ params }: PageProps<"/gift/[orderId]/send">) {
  const { orderId } = await params;
  return <GiftComposer orderId={orderId} meta={await giftMeta(orderId)} />;
}
