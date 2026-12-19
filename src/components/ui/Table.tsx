// README "Table": no frame, muted column heads, a hairline above each row, numbers right-aligned in mono,
// actions as text links. Cells: className "num" (right, mono) and "act" (right, text links). Facts = the key/value list.
import type { ReactNode, TableHTMLAttributes } from "react";
import { cx } from "./cx";

export function Table({ className, children, ...rest }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto">
      <table className={cx("zp-table", className)} {...rest}>
        {children}
      </table>
    </div>
  );
}

/** README "OfferHeader" facts: a two-column definition list (muted label, value). No icons. */
export function Facts({
  items,
  split,
  className,
}: {
  items: Array<{ label: ReactNode; value: ReactNode; key?: string }>;
  /** Right-align values (totals). */
  split?: boolean;
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <dl className={cx("zp-kv", split && "zp-kv--split", className)}>
      {items.map((it, i) => (
        <div key={it.key ?? i} className="contents">
          <dt>{it.label}</dt>
          <dd>{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Rows separated by hairlines (PassRow, DonationRow, SpendRow): `<Rows><li>…</li></Rows>`. */
export function Rows({
  children,
  className,
  flush,
  ...rest
}: { children: ReactNode; className?: string; flush?: boolean } & Omit<React.HTMLAttributes<HTMLUListElement>, "children" | "className">) {
  return <ul {...rest} className={cx("zp-list", flush && "zp-list--flush", className)}>{children}</ul>;
}
