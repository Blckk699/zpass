"use client";
// The pass number of this course held in this browser (IndexedDB), with the gold "Your pass" mark.
// Renders nothing when there is none: the page then offers buying instead. The lookup never leaves the browser.
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { getPassesForOffer } from "@/lib/pass-store";
import { fingerprint } from "@/lib/protocol";
import { PassNumber } from "@/components/ui/PassNumber";

export function LocalPassNumber({ offerId }: { offerId: string }) {
  const t = useTranslations("course");
  const [fp, setFp] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    getPassesForOffer(offerId)
      .then((ps) => alive && ps[0] && setFp(fingerprint(ps[0].pubkeyHex)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [offerId]);
  if (!fp) return null;
  return <PassNumber value={fp} size="lg" own ownLabel={t("yourPass")} />;
}
