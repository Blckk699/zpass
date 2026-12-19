"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

type Kind = "page" | "file" | "link";

const field = "mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-base outline-none focus:outline-2 focus:outline-accent-strong";

export function NewCourseForm({ maxFileMb }: { maxFileMb: number }) {
  const t = useTranslations("course");
  const router = useRouter();
  const [kind, setKind] = useState<Kind>("page");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (kind === "file") {
      const f = fd.get("file");
      if (!(f instanceof File) || f.size === 0) return setErr("file_missing");
      if (f.size > maxFileMb * 1024 * 1024) return setErr("file_too_large");
    }
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/dashboard/new/course/submit", { method: "POST", body: fd });
      const body = (await res.json().catch(() => ({}))) as { slug?: string; error?: string };
      if (!res.ok || !body.slug) throw new Error(body.error ?? "internal");
      router.push(`/o/${body.slug}`);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "internal");
      setBusy(false);
    }
  }

  const errKey = err && t.has(`errors.${err}`) ? `errors.${err}` : "errors.internal";

  return (
    <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5" encType="multipart/form-data">
      <label className="text-sm font-medium">
        {t("new.fields.title")}
        <input name="title" required maxLength={200} className={field} />
      </label>
      <label className="text-sm font-medium">
        {t("new.fields.description")}
        <textarea name="description" rows={3} maxLength={5000} className={field} />
      </label>
      <label className="text-sm font-medium">
        {t("new.fields.price")}
        <div className="mt-1 flex items-center rounded-xl border border-border bg-surface px-3 focus-within:outline-2 focus-within:outline-accent-strong">
          <input name="price" required inputMode="numeric" pattern="[0-9]*" placeholder="5000" className="h-11 w-full bg-transparent text-base outline-none" />
          <span aria-hidden className="text-muted">₸</span>
        </div>
      </label>

      <fieldset>
        <legend className="text-sm font-medium">{t("new.fields.kind")}</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {(["page", "file", "link"] as const).map((k) => (
            <label key={k} className={`card flex cursor-pointer items-start gap-2 p-3 text-sm ${kind === k ? "outline-2 outline-accent-strong" : ""}`}>
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="mt-1" />
              <span>
                <span className="font-medium">{t(`new.kinds.${k}`)}</span>
                <span className="block text-muted">{t(`new.kindHints.${k}`)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {kind === "page" && (
        <label className="text-sm font-medium">
          {t("new.fields.contentMd")}
          <textarea name="contentMd" rows={12} required className={`${field} font-mono text-sm`} placeholder={"# Lesson 1\n\nText, **bold**, [links](https://…)"} />
          <span className="mt-1 block font-normal text-muted">{t("new.mdHint")}</span>
        </label>
      )}
      {kind === "file" && (
        <label className="text-sm font-medium">
          {t("new.fields.file")}
          <input type="file" name="file" required className={field} />
          <span className="mt-1 block font-normal text-muted">{t("new.fileHint", { mb: maxFileMb })}</span>
        </label>
      )}
      {kind === "link" && (
        <label className="text-sm font-medium">
          {t("new.fields.url")}
          <input type="url" name="url" required placeholder="https://" className={field} />
          <span className="mt-1 block font-normal text-muted">{t("new.urlHint")}</span>
        </label>
      )}

      {err && <p role="alert" className="text-sm text-red-700 dark:text-red-400">{t(errKey)}</p>}
      <div>
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? t("new.creating") : t("new.create")}</button>
      </div>
    </form>
  );
}
