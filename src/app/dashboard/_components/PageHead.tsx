// One header block for the organizer's inner pages: a back link to the console, an optional eyebrow, the title,
// the lead and at most one primary action. Keeps sizes, spacing and the back link identical across /dashboard/*.
import Link from "next/link";
import type { ReactNode } from "react";

export function BackLink({ href = "/dashboard", children }: { href?: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 self-start rounded-md text-label text-text-muted no-underline hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <span aria-hidden>←</span>
      {children}
    </Link>
  );
}

export function PageHead({
  back,
  backHref,
  eyebrow,
  title,
  lead,
  action,
  className = "",
}: {
  back?: ReactNode;
  backHref?: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <header className={`flex flex-col gap-3 ${className}`}>
      {back && <BackLink href={backHref}>{back}</BackLink>}
      {eyebrow && <div className="mt-1">{eyebrow}</div>}
      <h1 className="text-display-md lg:text-display-lg text-balance break-words">{title}</h1>
      {lead && <p className="max-w-[40rem] text-body-lg text-text-muted text-pretty">{lead}</p>}
      {action && <div className="mt-2 flex flex-wrap items-center gap-3">{action}</div>}
    </header>
  );
}
