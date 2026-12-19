"use client";
// "Open the course": creates an access challenge and sends the browser to /c/<id>, which signs it with the pass
// from IndexedDB; on success /c sets the access cookie and redirects to /course/<offerId>.
// `primary` = the screen's one ink button (locked /course page); otherwise a text button (offer page, under Buy).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";

export function OpenCourseButton({ offerId, primary = false, short = false }: { offerId: string; primary?: boolean; short?: boolean }) {
  const t = useTranslations("course");
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <Button
        variant={primary ? "primary" : "text"}
        size={primary ? "lg" : "md"}
        block={primary}
        className={primary ? undefined : "self-start"}
        loading={busy}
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
        {t(short ? "goToCourse" : "openCourse")}
      </Button>
      {err && <p role="alert" className="text-body-sm text-danger">{t(err)}</p>}
    </div>
  );
}
