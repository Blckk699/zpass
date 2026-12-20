"use client";
// README "Field", "AmountInput", "Choice" (tabs), "Surface" and artboard Org-New-Course: label + underline fields in
// columns 1–7, the content type as tabs, the file drop area as a tonal block, one ink "Publish the course";
// the buyer preview is the one tonal block in columns 9–12 on desktop.
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { formatKzt } from "@/components/shell/format";
import { AmountInput } from "@/components/ui/AmountInput";
import { Button, ButtonLink, buttonClass } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { Kind } from "@/components/ui/Status";
import { Surface } from "@/components/ui/Surface";
import { cx } from "@/components/ui/cx";

type ContentKind = "page" | "file" | "link";
const KINDS: ContentKind[] = ["page", "file", "link"];

/** Which field an API error belongs to; the rest are shown under the form. */
const FIELD_OF: Record<string, "title" | "description" | "price" | "content"> = {
  title_required: "title", title_too_long: "title", description_too_long: "description", bad_price: "price",
  content_required: "content", content_too_long: "content", bad_url: "content", file_missing: "content", file_too_large: "content", quota_exceeded: "content",
};

export function NewCourseForm({ maxFileMb, kztPerZec, header }: { maxFileMb: number; kztPerZec?: number | null; header?: ReactNode }) {
  const t = useTranslations("course");
  const tOffer = useTranslations("offer");
  const locale = useLocale();
  const router = useRouter();
  const [kind, setKind] = useState<ContentKind>("page");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (!/^\d+$/.test(price) || Number(price) < 1) return setErr("bad_price");
    if (kind === "file") {
      const f = fd.get("file");
      if (!(f instanceof File) || f.size === 0) return setErr("file_missing");
      if (f.size > maxFileMb * 1024 * 1024) return setErr("file_too_large");
    }
    setBusy(true);
    setErr(null);
    try {
      if (kind === "file") {
        // #63: the file goes first, streamed to disk by its own request; the form then refers to it by id.
        const f = fd.get("file") as File;
        fd.delete("file");
        const up = await fetch("/dashboard/new/course/upload", {
          method: "POST",
          headers: { "content-type": "application/octet-stream", "x-file-name": encodeURIComponent(f.name) },
          body: f,
        });
        const ub = (await up.json().catch(() => ({}))) as { uploadId?: string; error?: string };
        if (!up.ok || !ub.uploadId) throw new Error(ub.error ?? "internal");
        fd.set("uploadId", ub.uploadId);
      } else {
        fd.delete("file");
      }
      const res = await fetch("/dashboard/new/course/submit", { method: "POST", body: fd });
      const body = (await res.json().catch(() => ({}))) as { slug?: string; error?: string };
      if (!res.ok || !body.slug) throw new Error(body.error ?? "internal");
      router.push(`/o/${body.slug}`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "internal");
      setBusy(false);
    }
  }

  const errText = err ? t(t.has(`errors.${err}`) ? `errors.${err}` : "errors.internal") : null;
  const errAt = (f: "title" | "description" | "price" | "content") => (err && FIELD_OF[err] === f ? errText : undefined);
  const formErr = err && !FIELD_OF[err] ? errText : null;

  return (
    <div className="zp-cols gap-y-12">
      <div className="flex min-w-0 flex-col gap-8 lg:col-span-7">
        {header}
        <form onSubmit={onSubmit} className="flex flex-col gap-8" encType="multipart/form-data" noValidate>
          <Field label={t("new.fields.title")} error={errAt("title")}>
            {(p) => <Input {...p} name="title" required maxLength={200} autoComplete="off" value={title} onChange={(e) => setTitle(e.target.value)} />}
          </Field>
          <Field label={t("new.fields.description")} hint={t("new.fields.descriptionHint")} error={errAt("description")}>
            {(p) => <Textarea {...p} name="description" rows={3} maxLength={5000} />}
          </Field>
          <div className="flex flex-col">
            <AmountInput
              label={t("new.fields.price")}
              value={price}
              onChange={setPrice}
              kztPerZec={kztPerZec}
              locale={locale}
              hint={t("new.priceHint")}
              error={errAt("price")}
            />
            <input type="hidden" name="price" value={price} />
          </div>

          <div className="flex flex-col gap-4">
            <p id="course-kind" className="zp-field__label">{t("new.fields.kind")}</p>
            <div role="tablist" aria-labelledby="course-kind" className="zp-tabs">
              {KINDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={kind === k}
                  aria-controls="course-content"
                  className="zp-tab min-h-11"
                  onClick={() => { setKind(k); setErr(null); }}
                >
                  {t(`new.kinds.${k}`)}
                </button>
              ))}
            </div>
            <input type="hidden" name="kind" value={kind} />
            <div id="course-content" role="tabpanel" aria-labelledby="course-kind">
              {kind === "page" && (
                <Field label={t("new.fields.contentMd")} hint={t("new.mdHint")} error={errAt("content")}>
                  {(p) => <Textarea {...p} mono name="contentMd" rows={12} required placeholder={"# Lesson 1\n\nText, **bold**, [links](https://…)"} />}
                </Field>
              )}
              {kind === "file" && (
                <div className="flex flex-col gap-2">
                  <label
                    className={cx(
                      "zp-surface relative flex cursor-pointer flex-col items-start gap-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-text",
                      dragging && "bg-surface-strong",
                    )}
                    onDragEnter={() => setDragging(true)}
                    onDragLeave={() => setDragging(false)}
                    onDrop={() => setDragging(false)}
                  >
                    <span className="text-body-strong break-all">{fileName ?? t("new.dropFile")}</span>
                    <span className={buttonClass({ size: "sm", className: "bg-bg" })} aria-hidden>{t("new.chooseFile")}</span>
                    {/* Covers the block, so a drop anywhere lands on the native input. */}
                    <input
                      type="file"
                      name="file"
                      required
                      aria-label={t("new.fields.file")}
                      aria-describedby="course-file-help"
                      aria-invalid={errAt("content") ? true : undefined}
                      className="absolute inset-0 cursor-pointer opacity-0"
                      onChange={(e) => { setFileName(e.target.files?.[0]?.name ?? null); setErr(null); }}
                    />
                  </label>
                  <p id="course-file-help" className={errAt("content") ? "zp-field__error" : "zp-field__hint"}>
                    {errAt("content") ?? t("new.fileHint", { mb: maxFileMb })}
                  </p>
                </div>
              )}
              {kind === "link" && (
                <Field label={t("new.fields.url")} hint={t("new.urlHint")} error={errAt("content")}>
                  {(p) => <Input {...p} mono type="url" name="url" required placeholder="https://" autoComplete="off" />}
                </Field>
              )}
            </div>
          </div>

          {formErr && <p role="alert" className="text-body-sm text-danger">{formErr}</p>}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button type="submit" variant="primary" size="lg" loading={busy} className="max-sm:w-full">{t("new.create")}</Button>
            <ButtonLink href="/dashboard" variant="text">{t("new.cancel")}</ButtonLink>
          </div>
        </form>
      </div>

      <aside className="flex flex-col gap-3 lg:sticky lg:top-8 lg:col-span-4 lg:col-start-9 lg:self-start">
        <p className="zp-field__label">{t("new.preview")}</p>
        <Surface className="flex flex-col gap-2">
          <Kind>{tOffer("type.course")}</Kind>
          <p className={cx("text-title-md break-words", !title.trim() && "text-text-muted")}>{title.trim() || t("new.previewTitle")}</p>
          <p className="text-body-strong">{price ? formatKzt(Number(price), locale) : "— ₸"}</p>
          <p className="text-body-sm text-text-muted">{t("new.fields.kind")}: {t(`new.kinds.${kind}`).toLocaleLowerCase(locale)}</p>
        </Surface>
      </aside>
    </div>
  );
}
