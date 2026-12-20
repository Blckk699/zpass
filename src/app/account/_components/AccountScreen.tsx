"use client";
// /account screens (#37). Signed out: sign in / create (password → 12 words → confirm three) / restore with the seed.
// Signed in: the vault (two-way sync with this browser), history, sign out, delete. All keys are derived here.
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Button, Checkbox, Field, Input, Note, Status, Surface, Textarea } from "@/components/ui";
import { formatKzt } from "@/components/shell/format";
import {
  NICK_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
  SEED_WORDS,
  entropyToMnemonic,
  mnemonicToEntropy,
  newEntropy,
  passwordStrength,
  splitMnemonic,
  validateNickname,
} from "../_lib/crypto";
import {
  ApiError,
  createAccount,
  deleteAccount,
  loadHistory,
  localState,
  me,
  recoverAccount,
  signIn,
  signOut,
  sync,
  type HistoryItem,
  type SyncResult,
} from "../_lib/client";

type Mode = "signin" | "create" | "restore";
const KNOWN_ERRORS = [
  "bad_login",
  "bad_nickname",
  "nickname_taken",
  "bad_recovery",
  "rate_limited",
  "network",
  "unwrap_failed",
  "limit_reached",
  "conflict",
  "too_large",
];

function errKey(e: unknown): string {
  const code = e instanceof ApiError ? e.code : "generic";
  return `error.${KNOWN_ERRORS.includes(code) ? code : "generic"}`;
}

export function AccountScreen() {
  const t = useTranslations("account");
  const [state, setState] = useState<"loading" | "out" | "in">("loading");
  const [nickname, setNickname] = useState("");
  const [mode, setMode] = useState<Mode>("signin");
  const [first, setFirst] = useState<SyncResult | null>(null);

  useEffect(() => {
    (async () => {
      const local = await localState().catch(() => null);
      if (!local) return setState("out");
      const acc = await me().catch(() => null);
      if (!acc) return setState("out");
      setNickname(acc.nickname);
      setState("in");
    })();
  }, []);

  const onIn = (nick: string, r: SyncResult) => {
    setNickname(nick);
    setFirst(r);
    setState("in");
  };

  if (state === "loading") return <p className="text-text-muted">{t("loading")}</p>;
  if (state === "in") return <SignedIn nickname={nickname} first={first} onOut={() => { setFirst(null); setState("out"); }} />;

  return (
    <div className="flex flex-col gap-8">
      <div role="tablist" aria-label={t("tabsLabel")} className="zp-tabs">
        {(["signin", "create", "restore"] as const).map((m) => (
          <button key={m} role="tab" type="button" aria-selected={mode === m} className="zp-tab" onClick={() => setMode(m)}>
            {t(`tabs.${m}`)}
          </button>
        ))}
      </div>
      {mode === "signin" && <SignInForm onIn={onIn} />}
      {mode === "create" && <CreateFlow onIn={onIn} />}
      {mode === "restore" && <RestoreForm onIn={onIn} />}
      <Honesty />
    </div>
  );
}

function Honesty() {
  const t = useTranslations("account.honest");
  return (
    <section className="flex flex-col gap-2" aria-labelledby="honest-h">
      <h2 id="honest-h" className="text-title-sm">{t("title")}</h2>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-body-sm text-text-muted">
        <li>{t("e2e")}</li>
        <li>{t("password")}</li>
        <li>{t("seed")}</li>
        <li>{t("nickname")}</li>
        <li>{t("metadata")}</li>
      </ul>
    </section>
  );
}

function Deriving({ progress }: { progress: number | null }) {
  const t = useTranslations("account");
  if (progress === null) return null;
  return (
    <p role="status" className="text-body-sm text-text-muted">
      {t("deriving", { pct: Math.round(progress * 100) })}
    </p>
  );
}

function NicknameField({ value, onChange, autoComplete }: { value: string; onChange: (v: string) => void; autoComplete: string }) {
  const t = useTranslations("account");
  return (
    <Field label={t("fields.nickname")} hint={t("fields.nicknameHint")}>
      {(p) => (
        <Input {...p} value={value} onChange={(e) => onChange(e.target.value)} maxLength={NICK_MAX} autoComplete={autoComplete}
          autoCapitalize="none" spellCheck={false} required />
      )}
    </Field>
  );
}

function PasswordFields({ pw, setPw, pw2, setPw2, labelKey }: { pw: string; setPw: (v: string) => void; pw2: string; setPw2: (v: string) => void; labelKey: string }) {
  const t = useTranslations("account");
  const strength = passwordStrength(pw);
  return (
    <>
      <Field label={t(labelKey)} hint={pw ? t(`strength.${strength}`) : t("fields.passwordHint", { min: PASSWORD_MIN })}>
        {(p) => <Input {...p} type="password" value={pw} onChange={(e) => setPw(e.target.value)} maxLength={PASSWORD_MAX} autoComplete="new-password" required />}
      </Field>
      <Field label={t("fields.password2")} error={pw2 && pw2 !== pw ? t("fields.mismatch") : undefined}>
        {(p) => <Input {...p} type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} maxLength={PASSWORD_MAX} autoComplete="new-password" required />}
      </Field>
    </>
  );
}

const passwordOk = (pw: string, pw2: string) => pw === pw2 && pw.length >= PASSWORD_MIN && passwordStrength(pw) !== "short";

// ---- sign in ----

function SignInForm({ onIn }: { onIn: (nick: string, r: SyncResult) => void }) {
  const t = useTranslations("account");
  const [nick, setNick] = useState("");
  const [pw, setPw] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = validateNickname(nick);
    if (!n) return setError("error.bad_nickname");
    setError(null);
    setProgress(0);
    try {
      onIn(n, await signIn(n, pw, setProgress));
    } catch (err) {
      setError(errKey(err));
    } finally {
      setProgress(null);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <NicknameField value={nick} onChange={setNick} autoComplete="username" />
      <Field label={t("fields.password")}>
        {(p) => <Input {...p} type="password" value={pw} onChange={(e) => setPw(e.target.value)} maxLength={PASSWORD_MAX} autoComplete="current-password" required />}
      </Field>
      {error && <Note tone="alert">{t(error)}</Note>}
      <Deriving progress={progress} />
      <div>
        <Button type="submit" variant="primary" size="lg" loading={progress !== null} disabled={!nick || !pw} className="max-sm:w-full">{t("signin")}</Button>
      </div>
    </form>
  );
}

// ---- create ----

function pickChecks(): number[] {
  const all = Array.from({ length: SEED_WORDS }, (_, i) => i);
  const picked: number[] = [];
  while (picked.length < 3) {
    const r = crypto.getRandomValues(new Uint32Array(1))[0] % all.length;
    picked.push(all.splice(r, 1)[0]);
  }
  return picked.sort((a, b) => a - b);
}

function CreateFlow({ onIn }: { onIn: (nick: string, r: SyncResult) => void }) {
  const t = useTranslations("account");
  const [step, setStep] = useState<"form" | "words" | "confirm">("form");
  const [nick, setNick] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [entropy, setEntropy] = useState<Uint8Array | null>(null);
  const [wrote, setWrote] = useState(false);
  const [checks, setChecks] = useState<number[]>([]);
  const [answers, setAnswers] = useState<string[]>(["", "", ""]);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const words = useMemo(() => (entropy ? entropyToMnemonic(entropy) : []), [entropy]);

  function toWords(e: React.FormEvent) {
    e.preventDefault();
    if (!validateNickname(nick)) return setError("error.bad_nickname");
    if (!passwordOk(pw, pw2)) return setError("error.password");
    setError(null);
    setEntropy(newEntropy());
    setStep("words");
  }

  async function finish(e: React.FormEvent) {
    e.preventDefault();
    if (!entropy) return;
    const ok = checks.every((idx, i) => answers[i].trim().toLowerCase() === words[idx]);
    if (!ok) return setError("error.checkWords");
    setError(null);
    setProgress(0);
    try {
      const n = validateNickname(nick)!;
      onIn(n, await createAccount(n, pw, entropy, setProgress));
    } catch (err) {
      setError(errKey(err));
      if (err instanceof ApiError && (err.code === "nickname_taken" || err.code === "bad_nickname")) setStep("form");
    } finally {
      setProgress(null);
    }
  }

  if (step === "form") {
    return (
      <form onSubmit={toWords} className="flex flex-col gap-6">
        <NicknameField value={nick} onChange={setNick} autoComplete="username" />
        <PasswordFields pw={pw} setPw={setPw} pw2={pw2} setPw2={setPw2} labelKey="fields.password" />
        {error && <Note tone="alert">{t(error)}</Note>}
        <div>
          <Button type="submit" variant="primary" size="lg" disabled={!nick || !pw || !pw2} className="max-sm:w-full">{t("create.next")}</Button>
        </div>
      </form>
    );
  }

  if (step === "words") {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h2 className="text-title-md">{t("create.wordsTitle")}</h2>
          <p className="text-text-muted">{t("create.wordsBody")}</p>
        </div>
        <Surface aria-label={t("create.wordsLabel")}>
          <ol className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
            {words.map((w, i) => (
              <li key={i} className="flex items-baseline gap-2 font-mono">
                <span className="w-6 text-right text-text-muted">{i + 1}</span>
                <span className="text-body-strong">{w}</span>
              </li>
            ))}
          </ol>
        </Surface>
        <Note tone="alert">{t("create.wordsWarning")}</Note>
        <Checkbox checked={wrote} onChange={(e) => setWrote(e.target.checked)}>{t("create.wrote")}</Checkbox>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" size="lg" disabled={!wrote} onClick={() => { setChecks(pickChecks()); setAnswers(["", "", ""]); setStep("confirm"); }}>
            {t("create.toConfirm")}
          </Button>
          <Button variant="text" onClick={() => setStep("form")}>{t("back")}</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={finish} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-title-md">{t("create.confirmTitle")}</h2>
        <p className="text-text-muted">{t("create.confirmBody")}</p>
      </div>
      {checks.map((idx, i) => (
        <Field key={idx} label={t("create.wordN", { n: idx + 1 })}>
          {(p) => (
            <Input {...p} value={answers[i]} autoCapitalize="none" autoComplete="off" spellCheck={false}
              onChange={(e) => setAnswers((a) => a.map((v, j) => (j === i ? e.target.value : v)))} required />
          )}
        </Field>
      ))}
      {error && <Note tone="alert">{t(error)}</Note>}
      <Deriving progress={progress} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="primary" size="lg" loading={progress !== null}>{t("create.finish")}</Button>
        <Button variant="text" onClick={() => setStep("words")}>{t("create.showAgain")}</Button>
      </div>
    </form>
  );
}

// ---- restore ----

function RestoreForm({ onIn }: { onIn: (nick: string, r: SyncResult) => void }) {
  const t = useTranslations("account");
  const [nick, setNick] = useState("");
  const [phrase, setPhrase] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = validateNickname(nick);
    if (!n) return setError("error.bad_nickname");
    const m = mnemonicToEntropy(splitMnemonic(phrase));
    if (!m.ok) return setError(m.error === "word" ? "error.seedWord" : m.error === "count" ? "error.seedCount" : "error.seedChecksum");
    if (!passwordOk(pw, pw2)) return setError("error.password");
    setError(null);
    setProgress(0);
    try {
      onIn(n, await recoverAccount(n, m.entropy, pw, setProgress));
    } catch (err) {
      setError(errKey(err));
    } finally {
      setProgress(null);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <p className="text-text-muted">{t("restore.body")}</p>
      <NicknameField value={nick} onChange={setNick} autoComplete="username" />
      <Field label={t("restore.phrase")} hint={t("restore.phraseHint")}>
        {(p) => <Textarea {...p} mono value={phrase} onChange={(e) => setPhrase(e.target.value)} autoCapitalize="none" autoComplete="off" spellCheck={false} required />}
      </Field>
      <PasswordFields pw={pw} setPw={setPw} pw2={pw2} setPw2={setPw2} labelKey="restore.newPassword" />
      {error && <Note tone="alert">{t(error)}</Note>}
      <Deriving progress={progress} />
      <div>
        <Button type="submit" variant="primary" size="lg" loading={progress !== null} className="max-sm:w-full">{t("restore.submit")}</Button>
      </div>
    </form>
  );
}

// ---- signed in ----

function SignedIn({ nickname, first, onOut }: { nickname: string; first: SyncResult | null; onOut: () => void }) {
  const t = useTranslations("account");
  const locale = useLocale();
  const [result, setResult] = useState<SyncResult | null>(first);
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [delPw, setDelPw] = useState("");
  const [delSure, setDelSure] = useState(false);

  const run = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await sync();
      setResult(r);
      setItems(await loadHistory(r.passes));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        await signOut();
        onOut();
        return;
      }
      setError(errKey(e));
    } finally {
      setBusy(false);
    }
  }, [onOut]);

  useEffect(() => {
    // Right after sign-in the flow has already synced: only load the history. Otherwise sync first.
    // In a task, not during the effect itself.
    const id = setTimeout(() => {
      if (first) void loadHistory(first.passes).then(setItems, (e) => setError(errKey(e)));
      else void run();
    }, 0);
    return () => clearTimeout(id);
  }, [first, run]);

  const day = new Intl.DateTimeFormat(locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-GB", { dateStyle: "medium", timeZone: "Asia/Almaty" });

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-3">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="text-title-md">{nickname}</span>
          <Status kind="verified">{t("signedIn")}</Status>
        </p>
        {result && (
          <p className="text-text-muted">
            {t("vaultSummary", { count: result.passes.length })}
            {result.uploaded > 0 && ` ${t("uploaded", { count: result.uploaded })}`}
            {result.restored > 0 && ` ${t("restored", { count: result.restored })}`}
          </p>
        )}
        {error && <Note tone="alert">{t(error)}</Note>}
        <div className="flex flex-wrap gap-3">
          <Button onClick={run} loading={busy}>{t("syncNow")}</Button>
          <Link href="/my" className="zp-btn zp-btn--text">{t("toPasses")}</Link>
        </div>
        <Note>{t("syncNote")}</Note>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="history-h">
        <h2 id="history-h" className="text-title-lg">{t("history.title")}</h2>
        {items === null ? (
          <p className="text-text-muted">{t("loading")}</p>
        ) : items.length === 0 ? (
          <p className="text-text-muted">{t("history.empty")}</p>
        ) : (
          <ul className="zp-list zp-list--flush">
            {items.map((h) => (
              <li key={h.orderId} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <span className="flex min-w-0 flex-col">
                  <Link href={`/p/${h.orderId}`} className="text-body-strong break-words">{h.offer.title}</Link>
                  <span className="text-body-sm text-text-muted">
                    {t(`history.type.${["event", "course", "fundraiser"].includes(h.offer.type) ? h.offer.type : "event"}`)} ·{" "}
                    {day.format(new Date(h.paidAt ?? h.createdAt))}
                    {h.checkedInAt && ` · ${t("history.checkedIn", { date: day.format(new Date(h.checkedInAt)) })}`}
                  </span>
                </span>
                <span className="flex items-baseline gap-3">
                  <span className="text-body-strong">{formatKzt(h.amountKzt, locale)}</span>
                  <Status kind={h.status === "paid" ? "paid" : h.status === "seen" ? "seen" : "awaiting"}>{t(`history.status.${h.status}`)}</Status>
                </span>
              </li>
            ))}
          </ul>
        )}
        <Note>{t("history.note")}</Note>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <Button variant="text" onClick={async () => { await signOut(); onOut(); }}>{t("signout")}</Button>
        </div>
        {!deleting ? (
          <div>
            <Button variant="text" className="text-danger" onClick={() => setDeleting(true)}>{t("delete.open")}</Button>
          </div>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError(null);
              try {
                await deleteAccount(delPw);
                onOut();
              } catch (err) {
                setError(errKey(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Note tone="alert">{t("delete.warning")}</Note>
            <Field label={t("fields.password")}>
              {(p) => <Input {...p} type="password" value={delPw} onChange={(e) => setDelPw(e.target.value)} autoComplete="current-password" required />}
            </Field>
            <Checkbox checked={delSure} onChange={(e) => setDelSure(e.target.checked)}>{t("delete.sure")}</Checkbox>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" variant="primary" loading={busy} disabled={!delSure || !delPw}>{t("delete.confirm")}</Button>
              <Button variant="text" onClick={() => setDeleting(false)}>{t("back")}</Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
