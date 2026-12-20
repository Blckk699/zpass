// Button: primary (gold in v3; ink inside a gold block), default (tonal), text (underlined), ink (the second
// strong action next to a gold one). No outlines, no icons inside.
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "default" | "text" | "ink";
export type ButtonSize = "sm" | "md" | "lg";

type Common = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Full width (the primary on phones). */
  block?: boolean;
  /** Keeps the width, swaps the label for "…" and a spinner, sets aria-busy and disables the button. */
  loading?: boolean;
  className?: string;
  children: ReactNode;
};

export function buttonClass({ variant = "default", size = "md", block, className }: Omit<Common, "children" | "loading">) {
  return cx(
    "zp-btn",
    variant === "primary" && "zp-btn--primary",
    variant === "text" && "zp-btn--text",
    variant === "ink" && "zp-btn--ink",
    size === "lg" && "zp-btn--lg",
    size === "sm" && "zp-btn--sm",
    block && "zp-btn--block",
    className,
  );
}

function Inner({ loading, children }: { loading?: boolean; children: ReactNode }) {
  if (!loading) return <>{children}</>;
  return (
    <>
      <span className="zp-btn__label--hidden">{children}</span>
      <span className="zp-btn__busy" aria-hidden>
        <Spinner />…
      </span>
    </>
  );
}

/** A `<button>`. Pass `type="submit"` in forms (default is "button"). */
export function Button({
  variant,
  size,
  block,
  loading,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className">) {
  return (
    <button
      type={type}
      className={buttonClass({ variant, size, block, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <Inner loading={loading}>{children}</Inner>
    </button>
  );
}

/** The same look on a link (next/link for internal paths; `external` renders a plain <a> with rel=noreferrer). */
export function ButtonLink({
  href,
  external,
  variant,
  size,
  block,
  className,
  children,
  ...rest
}: Omit<Common, "loading"> & { href: string; external?: boolean } & Omit<
    React.AnchorHTMLAttributes<HTMLAnchorElement>,
    "href" | "children" | "className"
  >) {
  const cls = buttonClass({ variant, size, block, className });
  if (external || /^[a-z]+:/i.test(href)) {
    return (
      <a href={href} className={cls} rel="noreferrer" {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} {...rest}>
      {children}
    </Link>
  );
}
