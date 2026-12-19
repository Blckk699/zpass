import { notFound } from "next/navigation";
import { loadOrder, toPayView } from "@/lib/orders";
import { PayScreen } from "@/components/pay/PayScreen";

// Payment page for one order: QR of the ZIP-321 request, amounts, countdown and live status.
export default async function PayPage({ params }: PageProps<"/pay/[orderId]">) {
  const { orderId } = await params;
  const rec = loadOrder(orderId);
  if (!rec) notFound();
  return <PayScreen initial={toPayView(rec)} />;
}
