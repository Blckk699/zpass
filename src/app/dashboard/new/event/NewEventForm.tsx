"use client";
// README "Organizer forms" (Org-New-Event): label + underline fields in columns 1–7, the buyer preview as the one
// tonal block in columns 9–12, one note, one ink primary.
import { useActionState, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ButtonLink, Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { Kind } from "@/components/ui/Status";
import { Note } from "@/components/ui/Note";
import { formatKzt } from "@/components/shell/format";
import { createEventAction, type NewEventState } from "./actions";

function defaultStart(): string {
  // Next Saturday-ish: a week from now at 19:00, in the organizer's local time.
  const d = new Date(Date.now() + 7 * 24 * 3_600_000);
  d.setHours(19, 0, 0, 0);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

const noop = () => () => {};

type Preview = { title: string; price: string; capacity: string; startsLocal: string; validityDays: string };

function digits(v: string): number | null {
  const s = v.replace(/[\s\u00a0\u202f]/g, "");
  return /^\d+$/.test(s) ? Number(s) : null;
}

export function NewEventForm() {
  const t = useTranslations("event");
  const tm = useTranslations("membership");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState<NewEventState, FormData>(createEventAction, {});
  const [start] = useState(defaultStart);
  const v = state.values ?? {};
  const err = state.errors ?? {};
  const [preview, setPreview] = useState<Preview>({
    title: v.title ?? "",
    price: v.price ?? "",
    capacity: v.capacity ?? "",
    startsLocal: v.startsLocal || start,
    validityDays: v.validityDays ?? "",
  });

  const errorText = (f: keyof NonNullable<NewEventState["errors"]>) =>
    err[f] ? t(f === "capacity" && err[f] === "tooSmall" ? "new.errors.seatsTooSmall" : `new.errors.${err[f]}`) : undefined;

  const dateTag = locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB";
  // Server and browser differ in time zone and ICU data: format the date only after hydration.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const startMs = mounted && preview.startsLocal ? new Date(preview.startsLocal).getTime() : NaN;
  const when = Number.isFinite(startMs)
    ? new Intl.DateTimeFormat(dateTag, {
        // Browsers ship no Kazakh month names ("M12"): numeric date there.
        ...(locale === "kk" ? { day: "2-digit", month: "2-digit", year: "numeric" } : { weekday: "long", day: "numeric", month: "long" }),
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(startMs)
    : null;
  const price = digits(preview.price);
  const seats = digits(preview.capacity);

  return (
    <div className="zp-cols mt-10">
      <form
        className="flex flex-col gap-8 lg:col-span-7"
        onInput={(e) => {
          const fd = new FormData(e.currentTarget);
          const g = (k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");
          setPreview({ title: g("title"), price: g("price"), capacity: g("capacity"), startsLocal: g("startsLocal"), validityDays: g("validityDays") });
        }}
        action={(fd) => {
          // The browser knows the organizer's time zone: send the start as unix ms.
          const local = fd.get("startsLocal");
          const ms = typeof local === "string" && local ? new Date(local).getTime() : NaN;
          fd.set("startsAt", Number.isFinite(ms) ? String(ms) : "");
          formAction(fd);
        }}
      >
        <Field label={t("new.fields.title")} error={errorText("title")}>
          {(p) => <Input {...p} name="title" required maxLength={120} defaultValue={v.title} placeholder={t("new.placeholders.title")} />}
        </Field>

        <Field label={t("new.fields.description")} hint={t("new.hints.description")} error={errorText("description")}>
          {(p) => <Textarea {...p} name="description" rows={4} maxLength={5000} defaultValue={v.description} placeholder={t("new.placeholders.description")} />}
        </Field>

        <Field label={t("new.fields.price")} hint={t("new.hints.price")} error={errorText("price")}>
          {(p) => (
            <span className="relative block">
              <Input {...p} name="price" required inputMode="numeric" pattern="[0-9 ]*" defaultValue={v.price} placeholder="5000" className="pr-10" />
              <span aria-hidden className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-text-muted">₸</span>
            </span>
          )}
        </Field>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-6">
          <Field label={t("new.fields.startsAt")} hint={t("new.hints.startsAt")} error={errorText("startsAt")}>
            {(p) => <Input {...p} type="datetime-local" name="startsLocal" required defaultValue={v.startsLocal || start} />}
          </Field>
          <Field label={t("new.fields.capacity")} hint={t("new.hints.capacity")} error={errorText("capacity")}>
            {(p) => <Input {...p} name="capacity" required inputMode="numeric" pattern="[0-9 ]*" defaultValue={v.capacity} placeholder="60" />}
          </Field>
        </div>

        {/* Memberships (#41): optional; empty = a one-off ticket. */}
        <Field label={tm("form.label")} hint={tm("form.hint")} error={err.validityDays ? tm("form.error") : undefined}>
          {(p) => <Input {...p} name="validityDays" inputMode="numeric" pattern="[0-9]*" defaultValue={v.validityDays} placeholder="30" />}
        </Field>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button type="submit" variant="primary" size="lg" loading={pending}>
            {t("new.submit")}
          </Button>
          <ButtonLink href="/dashboard" variant="text">
            {t("new.cancel")}
          </ButtonLink>
        </div>
      </form>

      <aside aria-labelledby="zp-preview" className="flex flex-col gap-4 lg:sticky lg:top-8 lg:col-span-4 lg:col-start-9">
        <h2 id="zp-preview" className="text-label text-text-muted">{t("new.preview")}</h2>
        <div className="flex flex-col gap-3 rounded-2xl bg-surface p-6 shadow-lift">
          <Kind>{t("new.previewType")}</Kind>
          <p className={`text-title-lg break-words ${preview.title.trim() ? "" : "text-text-muted"}`}>
            {preview.title.trim() || t("new.placeholders.title")}
          </p>
          {when && <p className="text-body text-text-muted">{when}</p>}
          {digits(preview.validityDays) ? <p className="text-body text-text-muted">{tm("validFor", { days: digits(preview.validityDays)! })}</p> : null}
          <p className="flex items-baseline justify-between gap-4 pt-2">
            <span className="text-title-md">{price != null ? formatKzt(price, locale) : "— ₸"}</span>
            {seats != null && seats > 0 && <span className="text-body-sm text-text-muted">{t("slot.seatsLeft", { left: seats, capacity: seats })}</span>}
          </p>
        </div>
        <Note>{t("new.afterPublish")}</Note>
      </aside>
    </div>
  );
}
