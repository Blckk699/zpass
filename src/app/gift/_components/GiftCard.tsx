"use client";
// The gift card (#42): a gold block with a ribbon, what the pass opens and the giver's greeting.
// Self-contained styles (Tailwind utilities + the --accent token) so it does not depend on shared CSS.
import { useTranslations } from "next-intl";
import type { OfferType } from "@/db/schema";
import { cx } from "@/components/ui";

const INK = "#151514";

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
    <article
      className={cx("relative isolate overflow-hidden rounded-[20px] p-6 sm:p-8 shadow-[0_18px_40px_-18px_rgba(122,86,0,0.55)]", className)}
      style={{
        color: INK,
        background:
          "radial-gradient(120% 90% at 100% 0%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 55%), linear-gradient(135deg, var(--accent) 0%, #E9A20E 100%)",
      }}
      aria-label={t("label")}
    >
      {/* Ribbon: one vertical and one horizontal band, with a bow where they cross. */}
      <span aria-hidden className="absolute inset-y-0 right-14 w-5 sm:right-20" style={{ background: "rgba(21,21,20,0.88)" }} />
      <span aria-hidden className="absolute inset-x-0 top-14 h-5" style={{ background: "rgba(21,21,20,0.88)" }} />
      <span
        aria-hidden
        className="absolute top-[38px] right-[38px] size-[52px] sm:right-[62px]"
        style={{
          background:
            "radial-gradient(circle at 30% 50%, transparent 9px, rgba(21,21,20,0.88) 10px, rgba(21,21,20,0.88) 15px, transparent 16px), radial-gradient(circle at 70% 50%, transparent 9px, rgba(21,21,20,0.88) 10px, rgba(21,21,20,0.88) 15px, transparent 16px)",
        }}
      />
      <div className="relative flex flex-col gap-10 pr-16 sm:pr-24">
        <span className="text-label font-semibold tracking-[0.08em] uppercase">{t("kicker")}</span>
        <div className="flex flex-col gap-1">
          {type && <span className="text-body-sm font-medium opacity-75">{to(type)}</span>}
          <h2 className="text-display-md text-balance break-words">{title}</h2>
          {when && <span className="text-body opacity-80">{when}</span>}
        </div>
      </div>
      {(greeting || placeholder) && (
        <blockquote
          className={cx(
            "relative mt-8 rounded-[14px] px-5 py-4 text-body whitespace-pre-line break-words",
            !greeting && "italic opacity-60",
          )}
          style={{ background: "rgba(255,255,255,0.55)" }}
        >
          {greeting || placeholder}
        </blockquote>
      )}
    </article>
  );
}
