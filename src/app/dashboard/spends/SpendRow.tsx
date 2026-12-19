"use client";
// One spend as a table row with inline editing (README "SpendRow", dashboard variant). The <form> lives in the
// last cell; the select and the description reach it through the `form` attribute, so the row stays a <tr>.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, Input, Select, Status } from "@/components/ui";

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

// Below `lg` the table reflows: every row and cell becomes a block.
const cell = "max-lg:block max-lg:border-0 max-lg:p-0";

export function SpendRow(p: Props) {
  const t = useTranslations("spends");
  const td = useTranslations("dashboard.spendsPage");
  const router = useRouter();
  const [offerId, setOfferId] = useState(p.offerId ?? "");
  const [label, setLabel] = useState(p.label ?? "");
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const len = [...label].length;
  const over = len > p.max;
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
  const formId = `spend-${id}`;
  const savedLabel = (p.label ?? "").trim();
  return (
    <tr className="max-lg:flex max-lg:flex-col max-lg:gap-3 max-lg:border-t max-lg:border-line max-lg:py-5">
      <td className={`num ${cell} max-lg:text-left`}>
        <span className="font-mono text-amount">−{p.amount}</span>
        <span className="lg:hidden text-text-muted"> ZEC</span>
      </td>
      <td className={`${cell} whitespace-nowrap`}>
        <span className="block text-body-sm">
          {p.day}
          {!p.confirmed && <span className="text-text-muted"> · {t("pending")}</span>}
        </span>
        <span className="block font-mono text-code text-text-muted" title={p.txid}>
          {p.txid.slice(0, 4)}…{p.txid.slice(-4)}
        </span>
      </td>
      <td className={`${cell} lg:min-w-56`}>
        <Select
          form={formId}
          aria-label={td("colFundraiser")}
          value={offerId}
          onChange={(e) => { setOfferId(e.target.value); setState("idle"); }}
        >
          <option value="">{t("notAttached")}</option>
          {p.fundraisers.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}
        </Select>
      </td>
      <td className={cell}>
        <Input
          form={formId}
          aria-label={td("colLabel")}
          aria-invalid={over || undefined}
          aria-describedby={`c-${id}`}
          value={label}
          maxLength={p.max * 2}
          placeholder={td("labelPlaceholder")}
          onChange={(e) => { setLabel(e.target.value); setState("idle"); }}
        />
        <span id={`c-${id}`} className={`mt-1 block text-caption tabular-nums ${over ? "text-danger" : "text-text-muted"}`}>
          {t("chars", { n: len, max: p.max })}
        </span>
        {error && <span role="alert" className="mt-1 block text-body-sm text-danger">{t(error)}</span>}
      </td>
      <td className={`act ${cell} max-lg:text-left`}>
        <form id={formId} onSubmit={save}>
          {dirty || state === "saving" ? (
            <Button type="submit" variant="primary" size="sm" loading={state === "saving"} disabled={over}>
              {t("save")}
            </Button>
          ) : state === "saved" ? (
            <Status kind="verified">{t("saved")}</Status>
          ) : !p.offerId ? (
            <Status kind="awaiting">{t("notAttached")}</Status>
          ) : savedLabel ? (
            <Status kind="verified">{td("published")}</Status>
          ) : (
            <Status kind="warning">{td("noDescription")}</Status>
          )}
        </form>
      </td>
    </tr>
  );
}
