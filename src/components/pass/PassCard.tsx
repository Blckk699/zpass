"use client";
// README "PassCard": the one tonal block on a page — what the pass opens, then its number. No ticket shape.
// `ghost`: payment seen, pass not issued yet (dots instead of the number, no marker, no status).
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Kind, PassNumber } from "@/components/ui";
import type { OfferType } from "@/db/schema";

export function PassCard({
  type,
  title,
  when,
  fingerprint,
  own,
  status,
  ghostLabel,
}: {
  type?: OfferType | null;
  title: string;
  when?: string | null;
  /** Omit for the ghost block. */
  fingerprint?: string;
  /** This browser holds the key: gold mark + "Your pass". */
  own?: boolean;
  status?: ReactNode;
  /** Ghost only: the muted word above the dots ("Pass"). */
  ghostLabel?: string;
}) {
  const to = useTranslations("offer.type");
  const t = useTranslations("pass");
  const ghost = !fingerprint;
  return (
    <article className={ghost ? "zp-pass zp-pass--ghost" : "zp-pass"}>
      <div className="zp-pass__body">
        {type && <Kind>{to(type)}</Kind>}
        <h2 className="zp-pass__title break-words">{title}</h2>
        {when && <span className="zp-pass__sub">{when}</span>}
      </div>
      <div className="zp-pass__no">
        {ghost ? (
          <>
            <Kind>{ghostLabel}</Kind>
            <div className="zp-pass__foot">
              <span className="zp-fp zp-fp--lg" aria-hidden>···· ···· ···· ····</span>
            </div>
          </>
        ) : (
          <>
            {own && (
              <span className="zp-yours">
                <span className="zp-own" aria-hidden />
                {t("yourPass")}
              </span>
            )}
            <div className="zp-pass__foot">
              <PassNumber value={fingerprint} size="lg" />
              {status}
            </div>
          </>
        )}
      </div>
    </article>
  );
}
