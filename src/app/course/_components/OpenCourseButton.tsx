"use client";
// "I already have a pass → Open course": creates an access challenge and sends the browser to /c/<id>,
// which signs it with the pass from IndexedDB; on success /c sets the access cookie and redirects to /course/<offerId>.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

export function OpenCourseButton({ offerId, primary = false, short = false }: { offerId: string; primary?: boolean; short?: boolean }) {
  const t = useTranslations("course");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        className={`${primary ? "btn-primary" : "btn-secondary"} w-full sm:w-auto`}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setErr(null);
          try {
            const res = await fetch("/api/challenges", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ offerId, purpose: "access" }),
            });
            const body = (await res.json().catch(() => ({}))) as { id?: string };
            if (!res.ok || !body.id) throw new Error(res.status === 429 ? "rateLimited" : "openError");
            router.push(`/c/${body.id}`);
          } catch (e) {
            setErr(e instanceof Error && e.message === "rateLimited" ? "rateLimited" : "openError");
            setBusy(false);
          }
        }}
      >
        {busy ? t("opening") : t(short ? "goToCourse" : "openCourse")}
      </button>
      {err && <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">{t(err)}</p>}
    </div>
  );
}
