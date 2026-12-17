"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cx } from "@/components/ui";

/* A navigation link that marks the current page (aria-current + the active look). */

const isActive = (pathname: string | null, href: string, isExact: boolean): boolean => {
  if (!pathname) return false;
  if (isExact || href === "/") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
};

const LOOK = {
  bar: {
    base: "inline-flex min-h-9 items-center gap-2 rounded-control px-3 text-sm font-medium transition-colors",
    on: "bg-surface-sunken text-fg",
    off: "text-muted hover:bg-surface-sunken hover:text-fg",
  },
  side: {
    base: "flex min-h-9 items-center gap-2.5 rounded-control px-3 text-sm font-medium transition-colors",
    on: "bg-surface-raised text-fg shadow-card ring-1 ring-line",
    off: "text-muted hover:bg-surface-sunken hover:text-fg",
  },
} as const;

export function NavLink({ href, children, look = "bar", isExact = false }: { href: string; children: ReactNode; look?: keyof typeof LOOK; isExact?: boolean }) {
  const isCurrent = isActive(usePathname(), href, isExact);
  const style = LOOK[look];
  return (
    <Link href={href} aria-current={isCurrent ? "page" : undefined} className={cx(style.base, isCurrent ? style.on : style.off)}>
      {children}
    </Link>
  );
}
