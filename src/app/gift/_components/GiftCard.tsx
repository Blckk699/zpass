"use client";
// The gift card (#42), design v3: a gold block (zp-block--accent) tied with an ink ribbon and a bow, what the pass
// opens and the giver's greeting. The block re-scopes text tokens, so muted text and the greeting box adapt.
import { useTranslations } from "next-intl";
import type { OfferType } from "@/db/schema";
import { cx } from "@/components/ui";

const RIBBON = "#17150F";

/** Ink ribbon across the top-right corner with a bow where the bands cross. Decorative. */
function Ribbon() {
  return (
    <svg aria-hidden focusable="false" viewBox="0 0 200 200" className="pointer-events-none absolute -top-2 -right-2 size-[150px] sm:size-[190px]">
      <rect x="118" y="0" width="22" height="200" fill={RIBBON} />
      <rect x="0" y="58" width="200" height="22" fill={RIBBON} />
      <path d="M129 69c-8-36-58-56-66-30-5 20 30 32 66 30z" fill={RIBBON} />
      <path d="M129 69c8-36 58-56 66-30 5 20-30 32-66 30z" fill={RIBBON} />
      <path d="M129 69l-20 44 11 2 9-20 9 20 11-2z" fill={RIBBON} />
      <circle cx="129" cy="69" r="10" fill="#35312A" />
      <path d="M74 42c10-14 34-8 46 16" stroke="#F4B728" strokeOpacity="0.35" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function GiftCard({
  type,
  title,
  when,
  greeting,
  placeholder,
  className,
}: {
  type?: OfferType | null;
  title: string;
  when?: string | null;
  greeting?: string;
  /** Shown muted when there is no greeting yet (composer preview). */
  placeholder?: string;
  className?: string;
}) {
  const t = useTranslations("gift.card");
  const to = useTranslations("offer.type");
  return (
    <article className={cx("zp-block zp-block--accent gap-8 overflow-hidden lg:min-h-[420px]", className)} aria-label={t("label")}>
      <Ribbon />
      <span className="text-label font-semibold uppercase tracking-[0.08em]">{t("kicker")}</span>
      <div className="relative flex flex-col gap-2 pr-10 sm:pr-24">
        {type && <span className="text-body-sm font-medium text-text-muted">{to(type)}</span>}
        <h2 className="text-display-md text-balance break-words lg:text-display-lg">{title}</h2>
        {when && <span className="text-body-lg text-text-muted">{when}</span>}
      </div>
      {(greeting || placeholder) && (
        <blockquote
          className={cx(
            "mt-auto rounded-[20px] bg-surface px-5 py-4 text-body-lg whitespace-pre-line break-words",
            !greeting && "text-text-muted italic",
          )}
        >
          {greeting || placeholder}
        </blockquote>
      )}
    </article>
  );
}
