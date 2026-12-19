"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

const KNOWN = [
  "bad_ufvk", "mainnet_key", "not_full_viewing_key", "bad_birthday", "bad_address", "mainnet_address",
  "transparent_address", "wallet_exists", "no_wallet", "zecd_rejected", "zecd_unavailable", "rate_limited", "unauthorized",
];

function useSubmit(url: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ addressVerified: boolean } | null>(null);
  async function send(body: unknown) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const b = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(KNOWN.includes(b?.error) ? `error.${b.error}` : "error.generic");
        return;
      }
      setResult(b);
      router.refresh();
    } catch {
      setError("error.generic");
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, result, send };
}

const input = "mt-1 w-full rounded-xl border border-border bg-surface px-3";

export function WalletForm({ defaultBirthday, tip, zcashmeIsMainnet }: { defaultBirthday: number | null; tip: number | null; zcashmeIsMainnet: boolean }) {
  const t = useTranslations("onboarding");
  const [ufvk, setUfvk] = useState("");
  const [birthday, setBirthday] = useState(defaultBirthday?.toString() ?? "");
  const [address, setAddress] = useState("");
  const { busy, error, send } = useSubmit("/api/organizer/wallet");

  return (
    <form
      className="mt-6 card flex flex-col gap-4 p-5"
      onSubmit={(e) => { e.preventDefault(); send({ ufvk, birthday: Number(birthday), address: address.trim() || undefined }); }}
    >
      <label className="text-sm font-medium">
        {t("ufvkLabel")}
        <textarea value={ufvk} onChange={(e) => setUfvk(e.target.value)} required rows={4} spellCheck={false} autoComplete="off"
          placeholder="uviewtest1…" className={`${input} py-2 font-mono text-xs`} />
        <span className="mt-1 block text-xs font-normal text-muted">{t("ufvkHelp")}</span>
      </label>
      <label className="text-sm font-medium">
        {t("birthdayLabel")}
        <input value={birthday} onChange={(e) => setBirthday(e.target.value.replace(/\D/g, ""))} inputMode="numeric" required
          className={`${input} h-11 tabular-nums`} />
        <span className="mt-1 block text-xs font-normal text-muted">{tip !== null ? t("birthdayHelp", { tip }) : t("birthdayHelpNoTip")}</span>
      </label>
      <label className="text-sm font-medium">
        {t("addressLabel")}
        <input value={address} onChange={(e) => setAddress(e.target.value)} spellCheck={false} autoComplete="off"
          placeholder="utest1…" className={`${input} h-11 font-mono text-xs`} />
        <span className="mt-1 block text-xs font-normal text-muted">{zcashmeIsMainnet ? t("zcashmeMainnet") : t("addressHelp")}</span>
      </label>
      <button type="submit" className="btn-primary self-start" disabled={busy || !ufvk.trim() || !birthday}>
        {busy ? t("registering") : t("registerButton")}
      </button>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{t(error)}</p>}
    </form>
  );
}

export function BindingForm() {
  const t = useTranslations("onboarding");
  const [address, setAddress] = useState("");
  const { busy, error, result, send } = useSubmit("/api/organizer/binding");
  return (
    <form className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={(e) => { e.preventDefault(); send({ address }); }}>
      <label className="flex-1 text-sm font-medium">
        {t("bindingAddressLabel")}
        <input value={address} onChange={(e) => setAddress(e.target.value)} required spellCheck={false} autoComplete="off"
          placeholder="utest1…" className={`${input} h-11 font-mono text-xs`} />
      </label>
      <button type="submit" className="btn-secondary" disabled={busy || !address.trim()}>{busy ? t("checking") : t("checkButton")}</button>
      {result && !error && (
        <p role="status" className="text-sm sm:basis-full">{result.addressVerified ? t("bindingVerified") : t("bindingForeign")}</p>
      )}
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-400 sm:basis-full">{t(error)}</p>}
    </form>
  );
}
