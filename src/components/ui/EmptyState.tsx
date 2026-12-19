// README "EmptyState": optional mono code, a display-md title, one muted sentence, one primary and at most one text button.
// Left-aligned; with `fill` the group sits at the bottom of the screen (thumb zone).
import type { ReactNode } from "react";
import { cx } from "./cx";

export function EmptyState({
  code,
  title,
  body,
  actions,
  fill,
  as: As = "h1",
  className,
}: {
  code?: string;
  title: ReactNode;
  body?: ReactNode;
  /** Usually <ButtonLink variant="primary" size="lg"> + optional <ButtonLink variant="text">. */
  actions?: ReactNode;
  fill?: boolean;
  /** Heading level: h1 when it is the page, h2 inside a page. */
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div className={cx("flex flex-col gap-3", fill && "flex-1 justify-end", className)}>
      {code && <p className="t-code text-text-muted">{code}</p>}
      <As className="t-display-md">{title}</As>
      {body && <p className="zp-measure text-text-muted">{body}</p>}
      {actions && <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">{actions}</div>}
    </div>
  );
}
