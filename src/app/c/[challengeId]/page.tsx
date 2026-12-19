import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getChallengeView } from "@/lib/challenges";
import { EmptyState } from "@/components/ui";
import { ChallengeResponder } from "@/components/challenge/ChallengeResponder";

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

// /c/<challengeId>: the guest's phone signs the challenge with the pass stored in this browser.
export default async function ChallengePage({ params }: PageProps<"/c/[challengeId]">) {
  const { challengeId } = await params;
  const view = getChallengeView(challengeId);
  if (!view) {
    const t = await getTranslations("challenge");
    return (
      <main className="zp-narrow flex min-h-[calc(100svh-8rem)] flex-1 flex-col pt-6 pb-12">
        <EmptyState fill title={t("notFound.title")} body={t("notFound.body")} />
      </main>
    );
  }
  return (
    <ChallengeResponder
      challengeId={view.id}
      offerId={view.offerId}
      offerSlug={view.offerSlug}
      offerTitle={view.offerTitle}
      purpose={view.purpose}
      open={view.status === "open"}
    />
  );
}
