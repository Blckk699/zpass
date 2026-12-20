"use client";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { createStream, type StreamFormState } from "./actions";

export function NewStreamForm() {
  const t = useTranslations("stream");
  const [state, action, pending] = useActionState<StreamFormState, FormData>(createStream, {});
  return (
    <form action={action} className="flex flex-col gap-6">
      <Field label={t("dash.title")} error={state.error === "errTitle" ? t("dash.errTitle") : undefined}>
        {(p) => <Input {...p} name="title" required maxLength={120} autoComplete="off" defaultValue={state.values?.title} />}
      </Field>
      <Field label={t("dash.description")} hint={t("dash.descriptionHint")} error={state.error === "errDescription" ? t("dash.errDescription") : undefined}>
        {(p) => <Textarea {...p} name="description" rows={3} maxLength={5000} defaultValue={state.values?.description} />}
      </Field>
      {state.error === "loggedOut" && <p role="alert" className="text-body-sm text-danger">{t("dash.loggedOut")}</p>}
      <div>
        <Button type="submit" variant="primary" size="lg" loading={pending} className="max-sm:w-full">{t("dash.create")}</Button>
      </div>
    </form>
  );
}
