"use client";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { createFundraiser } from "./actions";
import { DESCRIPTION_MAX, TITLE_MAX, type FundraiserFormState } from "./validate";

const field = "mt-1 block w-full rounded-xl border border-border bg-surface px-3 text-base outline-none focus:outline-2 focus:outline-accent-strong";

export function NewFundraiserForm() {
  const t = useTranslations("fundraiser");
  const [state, action, pending] = useActionState<FundraiserFormState, FormData>(createFundraiser, {});
  return (
    <form action={action} className="card flex flex-col gap-5 p-5">
      <label className="text-sm font-medium">
        {t("title")}
        <input name="title" defaultValue={state.values?.title} required maxLength={TITLE_MAX} autoComplete="off" className={`${field} h-11`} />
      </label>
      <label className="text-sm font-medium">
        {t("description")}
        <textarea name="description" defaultValue={state.values?.description} rows={6} maxLength={DESCRIPTION_MAX} className={`${field} py-2`} />
        <span className="mt-1 block text-xs font-normal text-muted">{t("descriptionHint")}</span>
      </label>
      <label className="text-sm font-medium">
        {t("goal")}
        <input name="goal" defaultValue={state.values?.goal} inputMode="numeric" pattern="[0-9 ]*" autoComplete="off" placeholder="500000" className={`${field} h-11 sm:max-w-xs`} />
        <span className="mt-1 block text-xs font-normal text-muted">{t("goalHint")}</span>
      </label>
      {state.error && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{t(state.error)}</p>}
      <div>
        <button type="submit" className="btn-primary" disabled={pending}>{pending ? t("creating") : t("create")}</button>
      </div>
    </form>
  );
}
