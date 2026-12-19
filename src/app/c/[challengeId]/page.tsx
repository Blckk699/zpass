import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getChallengeView } from "@/lib/challenges";
import { ChallengeResponder } from "@/components/challenge/ChallengeResponder";

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

// /c/<challengeId>: the guest's phone signs the challenge with the pass stored in this browser.
export default async function ChallengePage({ params }: PageProps<"/c/[challengeId]">) {
  const { challengeId } = await params;
  const view = getChallengeView(challengeId);
  if (!view) {
    const t = await getTranslations("challenge");
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-2xl font-semibold">{t("notFound.title")}</h1>
        <p className="text-neutral-600">{t("notFound.body")}</p>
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
