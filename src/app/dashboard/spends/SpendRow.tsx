"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

type Props = {
  txid: string;
  outindex: number;
  amount: string;
  day: string;
  confirmed: boolean;
  offerId: string | null;
  label: string | null;
  fundraisers: { id: string; title: string }[];
  max: number;
};

const ERRORS = ["label_too_long", "bad_offer", "not_found", "unauthorized"] as const;

export function SpendRow(p: Props) {
  const t = useTranslations("spends");
  const router = useRouter();
  const [offerId, setOfferId] = useState(p.offerId ?? "");
  const [label, setLabel] = useState(p.label ?? "");
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const len = [...label].length;
  const dirty = offerId !== (p.offerId ?? "") || label.trim() !== (p.label ?? "");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setState("saving");
    setError(null);
    try {
      const res = await fetch(`/api/spends/${p.txid}/${p.outindex}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ offerId: offerId || null, label }),
      });
      if (!res.ok) {
        const code = (await res.json().catch(() => ({})))?.error;
        setError((ERRORS as readonly string[]).includes(code) ? `error.${code}` : "error.generic");
        setState("idle");
        return;
      }
      setState("saved");
      router.refresh();
    } catch {
      setError("error.generic");
      setState("idle");
    }
  }

  const id = `${p.txid.slice(0, 12)}-${p.outindex}`;
  return (
    <li className="card p-4">
      <form onSubmit={save} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="text-lg font-semibold tabular-nums">−{p.amount} ZEC</span>
          <span className="text-sm text-muted">
            {p.day}
            {!p.confirmed && ` · ${t("pending")}`}
          </span>
          <span className="font-mono text-xs text-muted" title={p.txid}>
            {p.txid.slice(0, 12)}…{p.txid.slice(-6)}
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,14rem)_1fr_auto] sm:items-end">
          <label className="text-sm font-medium" htmlFor={`f-${id}`}>
            {t("fundraiser")}
            <select
              id={`f-${id}`}
              value={offerId}
              onChange={(e) => { setOfferId(e.target.value); setState("idle"); }}
              className="mt-1 h-11 w-full rounded-xl border border-border bg-surface px-3"
            >
              <option value="">{t("notAttached")}</option>
              {p.fundraisers.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium" htmlFor={`l-${id}`}>
            <span className="flex justify-between">
              {t("label")}
              <span className={`font-normal tabular-nums ${len > p.max ? "text-red-700 dark:text-red-400" : "text-muted"}`}>
                {t("chars", { n: len, max: p.max })}
              </span>
            </span>
            <input
              id={`l-${id}`}
              value={label}
              maxLength={p.max * 2}
              placeholder={t("labelPlaceholder")}
              onChange={(e) => { setLabel(e.target.value); setState("idle"); }}
              className="mt-1 h-11 w-full rounded-xl border border-border bg-surface px-3"
            />
          </label>
          <button type="submit" className="btn-primary" disabled={!dirty || len > p.max || state === "saving"}>
            {state === "saving" ? t("saving") : state === "saved" && !dirty ? t("saved") : t("save")}
          </button>
        </div>
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{t(error)}</p>}
      </form>
    </li>
  );
}
