import { PassView } from "@/components/pass/PassView";

export default async function PassPage({ params }: PageProps<"/p/[orderId]">) {
  const { orderId } = await params;
  return <PassView orderId={orderId} />;
}
