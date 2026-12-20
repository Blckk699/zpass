import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/db";
import { getRequestView } from "@/lib/tg/requests";
import { EmptyState } from "@/components/ui";
import { RequestScreen } from "./RequestScreen";

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// /tg/r/<id>: a payment request made in the Telegram bot (#40). Pays the requester's own wallet.
export default async function TgRequestPage({ params }: PageProps<"/tg/r/[id]">) {
  const { id } = await params;
  const view = getRequestView(getDb(), id);
  if (!view) {
    const t = await getTranslations("telegram.request");
    return (
      <main className="zp-narrow flex min-h-[calc(100svh-8rem)] flex-1 flex-col pt-6 pb-12">
        <EmptyState fill title={t("notFoundTitle")} body={t("notFoundBody")} />
      </main>
    );
  }
  return <RequestScreen initial={view} />;
}
