"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useId } from "react";
import { cx } from "./cx";

/*
  Tabs that are links: each tab is a URL (?tab=…), so the view can be shared and survives a reload. The current tab
  is marked with aria-current and an underline that slides to it. Use for the parts of one page (a customer's
  ledger, bills and settings), not for filters (Segmented). A tab can carry a count ("Bills 12").
*/

export interface TabItem {
  href: string;
  label: string;
  key: string;
  count?: number;
}

export function Tabs({ label, tabs, current }: { label: string; tabs: TabItem[]; current: string }) {
  const group = useId();
  return (
    <nav aria-label={label} className="no-print -mx-1 overflow-x-auto px-1">
      <ul className="flex gap-1 border-b border-line">
        {tabs.map((t) => {
          const isCurrent = t.key === current;
          return (
            <li key={t.key} className="relative shrink-0">
              <Link
                href={t.href}
                replace
                scroll={false}
                aria-current={isCurrent ? "page" : undefined}
                className={cx(
                  "inline-flex min-h-10 items-center gap-2 px-3 text-sm font-medium transition-colors duration-150",
                  isCurrent ? "text-fg" : "text-muted hover:text-fg",
                )}
              >
                {t.label}
                {t.count !== undefined ? (
                  <span className="rounded-full bg-surface-sunken px-1.5 py-0.5 text-xs text-muted tabular-nums">{t.count.toLocaleString("en-IN")}</span>
                ) : null}
              </Link>
              {isCurrent ? (
                <motion.span
                  aria-hidden
                  layoutId={`tab-${group}`}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary"
                />
              ) : null}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
