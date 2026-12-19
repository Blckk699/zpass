"use client";
// README "AmountInput": tenge typed big (Golos 600 32/36, ₸ muted, never mono), ≈ ZEC at the right in mono, ≤3 preset chips.
import { useId } from "react";
import { cx } from "./cx";

function zecFor(kzt: number, kztPerZec: number): string {
  return (kzt / kztPerZec).toFixed(8);
}

function group(n: number, locale?: string): string {
  // Thin no-break space as the thousands separator, as in the README number rules.
  return new Intl.NumberFormat(locale === "en" ? "en-US" : "ru-RU").format(n).replace(/[\s,\u00a0\u202f]/g, "\u202f");
}

export function AmountInput({
  label,
  value,
  onChange,
  kztPerZec,
  presets,
  min,
  error,
  hint,
  locale,
  name,
  className,
}: {
  label: React.ReactNode;
  /** Digits only, as typed ("" when empty). */
  value: string;
  onChange: (digits: string) => void;
  /** KZT per 1 ZEC; when given, shows "≈ 0.00950917 ZEC". */
  kztPerZec?: number | null;
  /** Up to three preset amounts in tenge, shown as chips under the field. */
  presets?: number[];
  /** Below this the caller should pass `error` (e.g. "Минимум 100 ₸"). */
  min?: number;
  error?: React.ReactNode;
  hint?: React.ReactNode;
  locale?: string;
  name?: string;
  className?: string;
}) {
  const id = useId();
  const n = value === "" ? null : Number(value);
  const help = error ?? hint;
  return (
    <div className={cx("zp-field", className)}>
      <label htmlFor={id} className="zp-field__label">{label}</label>
      <div className="zp-amount" data-invalid={error ? "true" : undefined}>
        <input
          id={id}
          name={name}
          inputMode="numeric"
          autoComplete="off"
          value={n != null && Number.isFinite(n) ? group(n, locale) : ""}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 12))}
          aria-invalid={error ? true : undefined}
          aria-describedby={help ? `${id}-help` : undefined}
          size={Math.max(2, (value || "").length + 1)}
          data-min={min}
        />
        <span className="zp-amount__unit" aria-hidden>₸</span>
        {kztPerZec && n ? <span className="zp-amount__zec">≈ {zecFor(n, kztPerZec)} ZEC</span> : null}
      </div>
      {help && <p id={`${id}-help`} className={error ? "zp-field__error" : "zp-field__hint"}>{help}</p>}
      {presets && presets.length > 0 && (
        <div className="zp-chips mt-2">
          {presets.slice(0, 3).map((p) => (
            <button key={p} type="button" className="zp-chip" aria-pressed={n === p} onClick={() => onChange(String(p))}>
              {group(p, locale)}&nbsp;₸
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
