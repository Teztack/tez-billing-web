import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight, type Icon } from "@/assets/icons";

/*
  A list of rows inside one card (tickets, customers, invoices …): denser and calmer than a stack of cards.

    <List label="Tickets">
      <ListRow href="/support/1" title="Export fails" meta="Updated Jan 5" trailing={<StatusBadge status="open" />} />
    </List>
*/

export function List({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ul aria-label={label} className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface-raised shadow-card">
      {children}
    </ul>
  );
}

/** One row. With `href` the whole row is the link (its accessible name is the title). */
export function ListRow({
  title,
  href,
  meta,
  trailing,
  icon: IconComponent,
}: {
  title: ReactNode;
  href?: string;
  meta?: ReactNode;
  trailing?: ReactNode;
  icon?: Icon;
}) {
  return (
    <li className="relative flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-surface-sunken/60 sm:px-5">
      {IconComponent ? (
        <span className="hidden size-9 shrink-0 place-items-center rounded-control bg-surface-sunken text-muted sm:grid">
          <IconComponent aria-hidden className="size-4" />
        </span>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-fg">
          {href ? (
            <Link
              href={href}
              className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-accent focus-visible:after:ring-inset"
            >
              {title}
            </Link>
          ) : (
            title
          )}
        </p>
        {meta ? <div className="mt-0.5 truncate text-sm text-muted">{meta}</div> : null}
      </div>
      {trailing ? <div className="shrink-0">{trailing}</div> : null}
      {href ? <ChevronRight aria-hidden className="size-4 shrink-0 text-subtle" /> : null}
    </li>
  );
}
