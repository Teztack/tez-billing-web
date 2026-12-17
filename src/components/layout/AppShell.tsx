"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
  The staff app frame: a sidebar (logo, main menu, secondary menu, the signed-in
  person) and the page area on a light grey background. On small screens the
  sidebar becomes a top bar with a scrollable menu. Generic: links, icons and the
  user card are passed in (components never fetch).
*/

export interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

export interface AppShellProps {
  siteName: string;
  nav: NavItem[];
  secondaryNav: NavItem[];
  user?: ReactNode;
  /** A small line under the site name (e.g. the product and its maker). */
  productLine?: ReactNode;
  children: ReactNode;
}

function isActive(pathname: string, href: string): boolean {
  // The middleware rewrites /<path> to /<tenant>/<path>; compare on the visible path's tail
  return pathname === href || pathname.endsWith(href) || pathname.includes(`${href}/`);
}

function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const isCurrent = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      aria-current={isCurrent ? "page" : undefined}
      className={cn(
        "flex min-h-9 shrink-0 items-center gap-3 rounded-lg px-3 text-sm text-muted transition-colors hover:bg-surface-raised hover:text-fg [&_svg]:size-4",
        isCurrent ? "bg-surface-raised font-medium text-fg" : undefined,
      )}
    >
      <span aria-hidden="true">{item.icon}</span>
      {item.label}
    </Link>
  );
}

function Logo({ siteName, productLine }: { siteName: string; productLine?: ReactNode }) {
  return (
    <Link href="/pos" className="flex items-center gap-2 px-1 text-fg">
      <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-md bg-accent text-xs font-bold text-accent-fg">
        {siteName.slice(0, 1).toUpperCase()}
      </span>
      <span className="min-w-0">
        <span className="block truncate font-semibold">{siteName}</span>
        {productLine ? <span className="block text-xs text-muted">{productLine}</span> : null}
      </span>
    </Link>
  );
}

export function AppShell({ siteName, nav, secondaryNav, user, productLine, children }: AppShellProps) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen bg-page md:flex">
      <a href="#main" className="no-print sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-card focus:bg-surface focus:p-2">
        Skip to content
      </a>
      <aside className="no-print flex flex-col gap-4 border-b border-line bg-surface p-3 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-r md:border-b-0">
        <Logo siteName={siteName} productLine={productLine} />
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto md:flex-1 md:flex-col md:overflow-visible">
          <p className="hidden px-3 pt-2 text-xs font-medium uppercase tracking-wide text-muted md:block">Menu</p>
          {nav.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} />
          ))}
        </nav>
        <nav aria-label="More" className="hidden flex-col gap-1 md:flex">
          {secondaryNav.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} />
          ))}
        </nav>
        {user ? <div className="hidden md:block">{user}</div> : null}
      </aside>
      <main id="main" className="min-w-0 flex-1 p-4 md:p-6">
        {children}
      </main>
    </div>
  );
}
