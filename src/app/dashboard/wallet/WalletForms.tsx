"use client";
// Wallet onboarding forms (ticket #10), design v2: label + underline fields, errors on the field they concern,
// one ink button. API and behaviour unchanged; the UFVK is sent once and never shown back.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, Field, Input, Note, Textarea } from "@/components/ui";

const KNOWN = [
  "bad_ufvk", "mainnet_key", "not_full_viewing_key", "bad_birthday", "bad_address", "mainnet_address",
  "transparent_address", "wallet_exists", "no_wallet", "zecd_rejected", "zecd_unavailable", "rate_limited", "unauthorized",
];
const UFVK_ERRORS = ["bad_ufvk", "mainnet_key", "not_full_viewing_key", "zecd_rejected"];
const BIRTHDAY_ERRORS = ["bad_birthday"];
const ADDRESS_ERRORS = ["bad_address", "mainnet_address", "transparent_address"];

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
        setError(KNOWN.includes(b?.error) ? b.error : "generic");
        return;
      }
      setResult(b);
      router.refresh();
    } catch {
      setError("generic");
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, result, send };
}

export function WalletForm({ defaultBirthday, tip, zcashmeIsMainnet }: { defaultBirthday: number | null; tip: number | null; zcashmeIsMainnet: boolean }) {
  const t = useTranslations("onboarding");
  const [ufvk, setUfvk] = useState("");
  const [birthday, setBirthday] = useState(defaultBirthday?.toString() ?? "");
  const [address, setAddress] = useState("");
  const { busy, error, send } = useSubmit("/api/organizer/wallet");
  const on = (codes: string[]) => (error && codes.includes(error) ? t(`error.${error}`) : undefined);
  const general = error && ![...UFVK_ERRORS, ...BIRTHDAY_ERRORS, ...ADDRESS_ERRORS].includes(error) ? t(`error.${error}`) : null;

  return (
    <form
      className="flex flex-col gap-8"
      onSubmit={(e) => { e.preventDefault(); send({ ufvk, birthday: Number(birthday), address: address.trim() || undefined }); }}
    >
      <Field label={t("ufvkLabel")} hint={t("ufvkHelp")} error={on(UFVK_ERRORS)}>
        {(p) => (
          <Textarea {...p} mono value={ufvk} onChange={(e) => setUfvk(e.target.value)} required rows={3} spellCheck={false}
            autoComplete="off" autoCapitalize="off" placeholder="uviewtest1…" />
        )}
      </Field>
      <Field label={t("birthdayLabel")} hint={tip !== null ? t("birthdayHelp", { tip }) : t("birthdayHelpNoTip")} error={on(BIRTHDAY_ERRORS)}>
        {(p) => (
          <Input {...p} mono value={birthday} onChange={(e) => setBirthday(e.target.value.replace(/\D/g, ""))} inputMode="numeric" required />
        )}
      </Field>
      <Field label={t("addressLabel")} hint={zcashmeIsMainnet ? t("zcashmeMainnet") : t("addressHelp")} error={on(ADDRESS_ERRORS)}>
        {(p) => (
          <Input {...p} mono value={address} onChange={(e) => setAddress(e.target.value)} spellCheck={false} autoComplete="off"
            autoCapitalize="off" placeholder="utest1…" />
        )}
      </Field>
      {general && <Note tone="alert">{general}</Note>}
      <div className="flex flex-col items-start gap-2">
        <Button type="submit" variant="primary" size="lg" loading={busy} disabled={!ufvk.trim() || !birthday} className="max-sm:w-full">
          {t("registerButton")}
        </Button>
        <Note>{t("syncNote")}</Note>
      </div>
    </form>
  );
}

export function BindingForm() {
  const t = useTranslations("onboarding");
  const [address, setAddress] = useState("");
  const { busy, error, result, send } = useSubmit("/api/organizer/binding");
  const fieldError = error && ADDRESS_ERRORS.includes(error) ? t(`error.${error}`) : undefined;
  return (
    <form className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:gap-x-6" onSubmit={(e) => { e.preventDefault(); send({ address }); }}>
      <Field label={t("bindingAddressLabel")} error={fieldError} className="flex-1">
        {(p) => (
          <Input {...p} mono value={address} onChange={(e) => setAddress(e.target.value)} required spellCheck={false} autoComplete="off"
            autoCapitalize="off" placeholder="utest1…" />
        )}
      </Field>
      <div>
        <Button type="submit" loading={busy} disabled={!address.trim()} className="max-sm:w-full">{t("checkButton")}</Button>
      </div>
      {result && !error && !result.addressVerified && (
        <p role="status" className="text-body text-warning sm:basis-full">{t("bindingForeign")}</p>
      )}
      {error && !fieldError && <Note tone="alert" className="sm:basis-full">{t(`error.${error}`)}</Note>}
    </form>
  );
}
