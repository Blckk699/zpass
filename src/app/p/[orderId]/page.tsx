import { getLocale } from "next-intl/server";
import { loadOrder } from "@/lib/orders";
import { passWhen, type PassMeta } from "@/components/pass/meta";
import { PassView } from "@/components/pass/PassView";

export default async function PassPage({ params }: PageProps<"/p/[orderId]">) {
  const { orderId } = await params;
  // Public offer facts for the pass block (type, title, date). The key itself stays in the browser.
  const rec = loadOrder(orderId);
  const locale = await getLocale();
  const meta: PassMeta | null = rec
    ? { offerId: rec.offer.id, type: rec.offer.type, title: rec.offer.title, when: passWhen(rec.offer.startsAt, locale) }
    : null;
  return <PassView orderId={orderId} meta={meta} />;
}
