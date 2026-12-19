import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { loadOrder, toPayView } from "@/lib/orders";
import { passWhen } from "@/components/pass/meta";
import { PayScreen } from "@/components/pay/PayScreen";

// Payment page for one order: the status as the title, QR of the ZIP-321 request, countdown and live status.
export default async function PayPage({ params }: PageProps<"/pay/[orderId]">) {
  const { orderId } = await params;
  const rec = loadOrder(orderId);
  if (!rec) notFound();
  const locale = await getLocale();
  return <PayScreen initial={toPayView(rec)} when={passWhen(rec.offer.startsAt, locale)} />;
}
