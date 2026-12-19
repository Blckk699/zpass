"use client";
// README "Field", "AmountInput", "Choice" and artboard Org-New-Fundraiser: label + underline fields in columns 1–7,
// what becomes public as a plain section with one checkbox, one ink "Publish the fundraiser"; the donor preview is the
// one tonal block in columns 9–12 on desktop.
import { useActionState, useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { formatKzt } from "@/components/shell/format";
import { AmountInput } from "@/components/ui/AmountInput";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/Field";
import { Kind } from "@/components/ui/Status";
import { Surface } from "@/components/ui/Surface";
import { cx } from "@/components/ui/cx";
import { createFundraiser } from "./actions";
import { DESCRIPTION_MAX, TITLE_MAX, type FundraiserFormState } from "./validate";

export function NewFundraiserForm({ header }: { header?: ReactNode }) {
  const t = useTranslations("fundraiser");
  const tOffer = useTranslations("offer");
  const locale = useLocale();
  const [state, action, pending] = useActionState<FundraiserFormState, FormData>(createFundraiser, {});
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState("");
  const [agreed, setAgreed] = useState(false); // controlled: survives the form reset after a refused submit
  const err = state.error;

  return (
    <div className="zp-cols gap-y-12">
      <div className="flex min-w-0 flex-col gap-8 lg:col-span-7">
        {header}
        <form action={action} className="flex flex-col gap-8">
          <Field label={t("title")} error={err === "errTitle" ? t("errTitle") : undefined}>
            {(p) => (
              <Input
                {...p}
                name="title"
                defaultValue={state.values?.title}
                required
                maxLength={TITLE_MAX}
                autoComplete="off"
                onChange={(e) => setTitle(e.target.value)}
              />
            )}
          </Field>
          <Field label={t("description")} hint={t("descriptionHint")} error={err === "errDescription" ? t("errDescription") : undefined}>
            {(p) => <Textarea {...p} name="description" defaultValue={state.values?.description} rows={6} maxLength={DESCRIPTION_MAX} />}
          </Field>
          <div className="flex flex-col">
            <AmountInput
              label={t("goal")}
              value={goal}
              onChange={setGoal}
              locale={locale}
              hint={t("goalHint")}
              error={err === "errGoal" ? t("errGoal") : undefined}
            />
            <input type="hidden" name="goal" value={goal} />
          </div>

          <section aria-labelledby="fund-public" className="flex flex-col gap-3">
            <h2 id="fund-public" className="text-title-sm">{t("publicTitle")}</h2>
            <p className="zp-measure text-text-muted">{t("publicBody")}</p>
            <Checkbox name="agree" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)}>{t("publicAgree")}</Checkbox>
          </section>

          {err === "loggedOut" && <p role="alert" className="text-body-sm text-danger">{t("loggedOut")}</p>}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button type="submit" variant="primary" size="lg" loading={pending} className="max-sm:w-full">{t("create")}</Button>
            <ButtonLink href="/dashboard" variant="text">{t("cancel")}</ButtonLink>
          </div>
        </form>
      </div>

      <aside className="flex flex-col gap-3 lg:sticky lg:top-8 lg:col-span-4 lg:col-start-9 lg:self-start">
        <p className="zp-field__label">{t("preview")}</p>
        <Surface className="flex flex-col gap-3">
          <Kind>{tOffer("type.fundraiser")}</Kind>
          <p className={cx("text-title-md break-words", !title.trim() && "text-text-muted")}>{title.trim() || t("previewTitle")}</p>
          <div className="zp-fig">
            <span className="zp-fig__k">{t("raised")}</span>
            <span className="zp-fig__v">0 <span className="text-label text-text-muted">ZEC</span></span>
          </div>
          {goal && Number(goal) > 0 && (
            <div className="flex flex-col gap-2">
              <div className="zp-bar" aria-hidden><span style={{ width: "0%" }} /></div>
              <p className="text-body-sm text-text-muted">{t("ofGoal", { percent: 0, goal: formatKzt(Number(goal), locale) })}</p>
            </div>
          )}
        </Surface>
      </aside>
    </div>
  );
}
