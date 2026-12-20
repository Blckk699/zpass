"use client";
// Reads the token from the fragment, removes it from the address bar, then signs in only after a click (#64).
// If another organizer is signed in on this device, says so first.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, ButtonLink, Note } from "@/components/ui";

type State =
  | { kind: "loading" }
  | { kind: "none" }
  | { kind: "ready"; token: string; current: string | null }
  | { kind: "busy"; token: string; current: string | null }
  | { kind: "error"; code: "bad_link" | "rate_limited" | "generic"; token?: string; current?: string | null };

export function LinkSignIn() {
  const t = useTranslations("onboarding.link");
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("k") ?? "";
    if (window.location.hash) history.replaceState(null, "", window.location.pathname);
    (async () => {
      if (!/^[0-9a-f]{64}$/.test(token)) return setState({ kind: "none" });
      const me = await fetch("/api/organizer", { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<{ profileName?: string }>) : null))
        .catch(() => null);
      setState({ kind: "ready", token, current: me?.profileName ?? null });
    })();
  }, []);

  if (state.kind === "loading") return <p className="text-text-muted">{t("loading")}</p>;
  if (state.kind === "none") {
    return (
      <>
        <p className="text-body-lg text-text-muted">{t("noToken")}</p>
        <div>
          <ButtonLink href="/login" variant="primary" size="lg">{t("toLogin")}</ButtonLink>
        </div>
      </>
    );
  }

  const token = "token" in state ? state.token : undefined;
  const current = ("current" in state ? state.current : null) ?? null;
  return (
    <>
      <p className="text-body-lg text-text-muted">{t("body")}</p>
      {current && <Note tone="alert">{t("switch", { name: current })}</Note>}
      {state.kind === "error" && <Note tone="alert">{t(`error.${state.code}`)}</Note>}
      <div className="flex flex-wrap gap-3">
        <Button
          variant="primary"
          size="lg"
          loading={state.kind === "busy"}
          disabled={!token}
          onClick={async () => {
            if (!token) return;
            setState({ kind: "busy", token, current });
            const res = await fetch("/api/session", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ token }),
            }).catch(() => null);
            if (res?.ok) return router.replace("/dashboard");
            const code = res?.status === 401 ? "bad_link" : res?.status === 429 ? "rate_limited" : "generic";
            setState({ kind: "error", code, token, current });
          }}
        >
          {t("confirm")}
        </Button>
        <ButtonLink href="/" variant="text">{t("cancel")}</ButtonLink>
      </div>
      <Note>{t("note")}</Note>
    </>
  );
}
