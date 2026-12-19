// README "Field": a label, a value on an underline, one line of help. No box. Plus Input / Textarea / Select / Checkbox.
import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";

type FieldProps = {
  label: ReactNode;
  hint?: ReactNode;
  /** A sentence that says what to do; replaces the hint and turns the underline danger. */
  error?: ReactNode;
  className?: string;
};

/**
 * Label + underlined control + hint/error, wired for a11y (htmlFor, aria-describedby, aria-invalid).
 * Pass the control as a render function: `{(p) => <Input {...p} name="title" />}`.
 */
export function Field({
  label,
  hint,
  error,
  className,
  id: idProp,
  children,
}: FieldProps & {
  id?: string;
  children: (control: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode;
}) {
  const auto = useId();
  const id = idProp ?? auto;
  const helpId = `${id}-help`;
  const help = error ?? hint;
  return (
    <div className={cx("zp-field", className)}>
      <label htmlFor={id} className="zp-field__label">{label}</label>
      {children({ id, "aria-describedby": help ? helpId : undefined, "aria-invalid": error ? true : undefined })}
      {error ? (
        <p id={helpId} className="zp-field__error">{error}</p>
      ) : hint ? (
        <p id={helpId} className="zp-field__hint">{hint}</p>
      ) : null}
    </div>
  );
}

/** Underlined input, 17/26 (no iOS zoom). `mono` for addresses, keys and links. Use `aria-invalid` for the error state. */
export function Input({ mono, className, ...rest }: { mono?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx("zp-input", mono && "zp-input--mono", className)} {...rest} />;
}

/** Underlined textarea, min 88 px, grows with content. `mono` = the UFVK variant (13/22, breaks anywhere). */
export function Textarea({ mono, className, ...rest }: { mono?: boolean } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx("zp-textarea", mono && "zp-textarea--mono", className)} {...rest} />;
}

/** Native select on the same underline, chevron-down at the right. */
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="zp-selectwrap block">
      <select className={cx("zp-select", className)} {...rest}>
        {children}
      </select>
      <Icon name="chevron-down" />
    </span>
  );
}

/** README "Choice": 20 px box with a 1.5 px line-strong edge (the only outlined shape); the whole row is the target. */
export function Checkbox({ children, className, ...rest }: { children: ReactNode } & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <label className={cx("zp-check relative", className)}>
      <input type="checkbox" {...rest} />
      <span className="zp-check__box" aria-hidden>
        <Icon name="check" size="sm" />
      </span>
      <span className="t-body">{children}</span>
    </label>
  );
}
