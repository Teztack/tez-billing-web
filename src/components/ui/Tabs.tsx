"use client";

import Link from "next/link";
import { cx } from "./cx";

/*
  Tabs that are links: each tab is a URL (?tab=…), so the view can be shared and survives a reload. The current
  tab is marked with aria-current. Use for sibling views of one page (settings sections), not for filters.
*/
export function Tabs({ label, tabs, current }: { label: string; tabs: Array<{ href: string; label: string; key: string }>; current: string }) {
  return (
    <nav aria-label={label} className="-mx-1 overflow-x-auto px-1">
      <ul className="flex gap-1 border-b border-line">
        {tabs.map((t) => {
          const isCurrent = t.key === current;
          return (
            <li key={t.key} className="shrink-0">
              <Link
                href={t.href}
                replace
                scroll={false}
                aria-current={isCurrent ? "page" : undefined}
                className={cx(
                  "-mb-px inline-flex min-h-10 items-center border-b-2 px-3 text-sm font-medium transition-colors duration-150",
                  isCurrent ? "border-primary text-fg" : "border-transparent text-muted hover:border-line-strong hover:text-fg",
                )}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
