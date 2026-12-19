// README "Toast": ink ground, one short sentence, optional underlined action; bottom centre, the only shadowed element
// besides the language menu. Presentational: the caller owns the timer (4 s; errors stay until resolved).
import type { ReactNode } from "react";

export function Toast({
  children,
  action,
  error,
}: {
  children: ReactNode;
  action?: { label: ReactNode; onClick: () => void };
  /** role=alert instead of role=status. */
  error?: boolean;
}) {
  return (
    <div className="zp-toast-region">
      <div className="zp-toast" role={error ? "alert" : "status"}>
        <span>{children}</span>
        {action && (
          <button type="button" onClick={action.onClick}>
            {action.label}
          </button>
        )}
      </div>
    </div>
  );
}
