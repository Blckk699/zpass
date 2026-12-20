// Server-side public facts for a gift card: offer type, title and date. Never the key (that lives in the fragment).
import { getLocale } from "next-intl/server";
import { loadOrder } from "@/lib/orders";
import { passWhen, type PassMeta } from "@/components/pass/meta";

export async function giftMeta(orderId: string): Promise<PassMeta | null> {
  const rec = loadOrder(orderId);
  if (!rec) return null;
  const locale = await getLocale();
  return { offerId: rec.offer.id, type: rec.offer.type, title: rec.offer.title, when: passWhen(rec.offer.startsAt, locale) };
}
