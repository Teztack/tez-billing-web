import Link from "next/link";
import type { ReactNode } from "react";
import type { Icon } from "@/assets/icons";
import { cx } from "@/components/ui";
import { NavLink } from "./NavLink";
import { StoreMark } from "./StoreMark";

/*
  The staff app frame: a sidebar on the page background (store mark, main menu, secondary menu, the signed-in
  person) and the page in the shell's container. On small screens the sidebar becomes a top bar with a
  scrollable menu. Generic: links, icons and the user card are passed in (components never fetch).
*/

export interface NavItem {
  href: string;
  label: string;
  icon: Icon;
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

function NavItems({ items, className }: { items: NavItem[]; className?: string }) {
  return (
    <>
      {items.map(({ href, label, icon: IconComponent }) => (
        <li key={href} className={cx("shrink-0", className)}>
          <NavLink href={href} look="side">
            <IconComponent aria-hidden className="size-4" />
            <span>{label}</span>
          </NavLink>
        </li>
      ))}
    </>
  );
}

function Brand({ siteName, productLine }: { siteName: string; productLine?: ReactNode }) {
  return (
    <Link href="/pos" className="flex min-w-0 items-center gap-2.5 rounded-control px-1">
      <StoreMark name={siteName} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-fg">{siteName}</span>
        {productLine ? <span className="block truncate text-xs text-subtle">{productLine}</span> : null}
      </span>
    </Link>
  );
}

export function AppShell({ siteName, nav, secondaryNav, user, productLine, children }: AppShellProps) {
  return (
    <div className="min-h-dvh md:flex">
      <a
        href="#main"
        className="no-print sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-surface-raised focus:px-3 focus:py-2 focus:shadow-pop"
      >
        Skip to content
      </a>
      <aside className="no-print z-40 flex flex-col gap-4 md:sticky md:top-0 border-b border-line bg-surface p-3 md:h-dvh md:w-64 md:shrink-0 md:gap-6 md:border-r md:border-b-0 md:p-4">
        <Brand siteName={siteName} productLine={productLine} />
        <nav aria-label="Main" className="-mx-1 overflow-x-auto px-1 md:mx-0 md:flex-1 md:overflow-visible md:px-0">
          <ul className="flex gap-1 md:flex-col">
            <NavItems items={nav} />
            <NavItems items={secondaryNav} className="md:hidden" />
          </ul>
        </nav>
        <nav aria-label="More" className="hidden md:block">
          <ul className="flex flex-col gap-1">
            <NavItems items={secondaryNav} />
          </ul>
        </nav>
        {user ? <div>{user}</div> : null}
      </aside>
      <main id="main" className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">{children}</div>
      </main>
    </div>
  );
}
