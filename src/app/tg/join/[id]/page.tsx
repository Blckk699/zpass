import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/db";
import { botUsername, getJoinView } from "@/lib/tg/access";
import { EmptyState } from "@/components/ui";
import { JoinResponder } from "./JoinResponder";

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

// /tg/join/<id>: the bot sends a buyer here; the browser signs the join challenge with the pass (#39).
export default async function TgJoinPage({ params }: PageProps<"/tg/join/[id]">) {
  const { id } = await params;
  const db = getDb();
  const view = getJoinView(db, id);
  if (!view) {
    const t = await getTranslations("telegram.join");
    return (
      <main className="zp-narrow flex min-h-[calc(100svh-8rem)] flex-1 flex-col pt-6 pb-12">
        <EmptyState fill title={t("notFoundTitle")} body={t("notFoundBody")} />
      </main>
    );
  }
  return <JoinResponder view={view} bot={botUsername(db)} />;
}
