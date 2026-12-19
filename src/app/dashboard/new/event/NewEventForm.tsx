"use client";
import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { createEventAction, type NewEventState } from "./actions";

const input =
  "mt-1 block w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-base outline-none focus:outline-2 focus:outline-accent-strong aria-[invalid=true]:border-red-600";

function defaultStart(): string {
  // Next Saturday-ish: a week from now at 19:00, in the organizer's local time.
  const d = new Date(Date.now() + 7 * 24 * 3_600_000);
  d.setHours(19, 0, 0, 0);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function NewEventForm() {
  const t = useTranslations("event");
  const [state, formAction, pending] = useActionState<NewEventState, FormData>(createEventAction, {});
  const [start] = useState(defaultStart);
  const v = state.values ?? {};
  const err = state.errors ?? {};

  const fieldError = (f: keyof NonNullable<NewEventState["errors"]>) =>
    err[f] ? (
      <p id={`${f}-err`} role="alert" className="mt-1 text-sm text-red-700 dark:text-red-400">
        {t(`new.errors.${err[f]}`)}
      </p>
    ) : null;

  return (
    <form
      className="mt-8 flex flex-col gap-5"
      action={(fd) => {
        // The browser knows the organizer's time zone: send the start as unix ms.
        const local = fd.get("startsLocal");
        const ms = typeof local === "string" && local ? new Date(local).getTime() : NaN;
        fd.set("startsAt", Number.isFinite(ms) ? String(ms) : "");
        formAction(fd);
      }}
    >
      <label className="text-sm font-medium">
        {t("new.fields.title")}
        <input
          name="title" required maxLength={120} defaultValue={v.title} placeholder={t("new.placeholders.title")}
          aria-invalid={!!err.title} aria-describedby={err.title ? "title-err" : undefined} className={input}
        />
        {fieldError("title")}
      </label>

      <label className="text-sm font-medium">
        {t("new.fields.description")} <span className="font-normal text-muted">{t("new.optional")}</span>
        <textarea
          name="description" rows={4} maxLength={5000} defaultValue={v.description} placeholder={t("new.placeholders.description")}
          aria-invalid={!!err.description} className={`${input} resize-y`}
        />
        {fieldError("description")}
      </label>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium">
          {t("new.fields.price")}
          <div className="relative">
            <input
              name="price" required inputMode="numeric" pattern="[0-9 ]*" defaultValue={v.price} placeholder="5000"
              aria-invalid={!!err.price} className={`${input} pr-9`}
            />
            <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted">₸</span>
          </div>
          {fieldError("price")}
        </label>
        <label className="text-sm font-medium">
          {t("new.fields.capacity")}
          <input
            name="capacity" required inputMode="numeric" pattern="[0-9 ]*" defaultValue={v.capacity} placeholder="50"
            aria-invalid={!!err.capacity} className={input}
          />
          {fieldError("capacity")}
        </label>
      </div>

      <label className="text-sm font-medium">
        {t("new.fields.startsAt")}
        <input
          type="datetime-local" name="startsLocal" required defaultValue={v.startsLocal || start}
          aria-invalid={!!err.startsAt} className={input}
        />
        {fieldError("startsAt")}
      </label>

      <p className="text-sm text-muted">{t("new.payoutNote")}</p>

      <button type="submit" className="btn-primary self-start" disabled={pending}>
        {pending ? t("new.creating") : t("new.submit")}
      </button>
    </form>
  );
}
