// README "Motion": a 16 px spinner, only while signing or while a button is loading.
import { cx } from "./cx";

export function Spinner({ className, label }: { className?: string; label?: string }) {
  return <span className={cx("zp-spinner", className)} role={label ? "status" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
