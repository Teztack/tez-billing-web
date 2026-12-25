import Link from "next/link";
import type { ReactNode } from "react";
import type { Icon } from "@/assets/icons";
import { MobileNav } from "./MobileNav";
import { NavLink } from "./NavLink";
import { StaffProviders } from "./StaffProviders";
import { StoreMark } from "./StoreMark";

/*
  The staff app frame (ADR-0004): a slim icon rail on the left that opens to show the labels and groups (Sell,
  Customers, Stock, Money) when pointed at or tabbed into, with Help, Settings and "Powered by Teztack" at its
  foot; a top bar with the store, search anything (Ctrl+K), the main action and the account menu; the page below.
  On phones the top bar's menu button opens the full menu as a sheet. Generic: everything is passed in.
*/

export interface NavItem {
  href: string;
  label: string;
  icon: Icon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export interface AppShellProps {
  siteName: string;
  homeHref: string;
  groups: NavGroup[];
  secondaryNav: NavItem[];
  /** Search anything (the top bar). */
  search?: ReactNode;
  /** The main action, on the right of the top bar ("New bill"). */
  action?: ReactNode;
  user?: ReactNode;
  /** The very bottom of the menu ("Powered by Teztack"). */
  foot?: ReactNode;
  children: ReactNode;
}

/** Labels and headings show when the rail is open (hover or keyboard focus); they stay in the accessibility tree. */
const LABEL = "truncate opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100 group-focus-within/rail:opacity-100";

function NavItems({ items, isRail }: { items: NavItem[]; isRail?: boolean }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map(({ href, label, icon: IconComponent }) => (
        <li key={href}>
          <NavLink href={href} look="side">
            <IconComponent aria-hidden className="size-4" />
            <span className={isRail ? LABEL : undefined}>{label}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

function Brand({ siteName, href }: { siteName: string; href: string }) {
  return (
    <Link href={href} className="flex min-w-0 items-center gap-2.5 rounded-control">
      <StoreMark name={siteName} />
      <span className="block min-w-0 truncate text-sm font-semibold text-fg">{siteName}</span>
    </Link>
  );
}

function MenuBody({ groups, secondaryNav, foot, isRail }: Pick<AppShellProps, "groups" | "secondaryNav" | "foot"> & { isRail?: boolean }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <nav aria-label="Main" className="-mx-1 min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-1">
        <div className="flex flex-col gap-4">
          {groups.map((g) => (
            <section key={g.label} aria-label={g.label}>
              <h2 className={`mb-1 px-3 text-xs font-medium text-muted ${isRail ? LABEL : ""}`}>{g.label}</h2>
              <NavItems items={g.items} isRail={isRail} />
            </section>
          ))}
        </div>
      </nav>
      <div className="flex flex-col gap-3 border-t border-line pt-3">
        <nav aria-label="More">
          <NavItems items={secondaryNav} isRail={isRail} />
        </nav>
        {foot ? <div className={isRail ? LABEL : undefined}>{foot}</div> : null}
      </div>
    </div>
  );
}

function TopBar({
  siteName,
  homeHref,
  search,
  action,
  user,
  mobileMenu,
}: Pick<AppShellProps, "siteName" | "homeHref" | "search" | "action" | "user"> & { mobileMenu: ReactNode }) {
  return (
    <header className="no-print sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-surface/95 px-3 py-2 backdrop-blur-sm sm:px-6">
      {mobileMenu}
      <div className="hidden shrink-0 md:block">
        <Brand siteName={siteName} href={homeHref} />
      </div>
      <div className="flex min-w-0 flex-1 justify-center">{search}</div>
      <div className="hidden sm:block">{action}</div>
      {user}
    </header>
  );
}

export function AppShell({ siteName, homeHref, groups, secondaryNav, search, action, user, foot, children }: AppShellProps) {
  return (
    <StaffProviders>
      <div className="min-h-dvh">
        <a
          href="#main"
          className="no-print sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-surface-raised focus:px-3 focus:py-2 focus:shadow-pop"
        >
          Skip to content
        </a>
        <aside className="group/rail no-print fixed inset-y-0 left-0 z-40 hidden w-16 flex-col gap-4 overflow-hidden border-r border-line bg-surface p-2 shadow-none transition-shadow duration-150 hover:w-60 hover:shadow-pop focus-within:w-60 focus-within:shadow-pop md:flex">
          <div className="grid h-10 place-items-start pl-2">
            <StoreMark name={siteName} />
          </div>
          <MenuBody groups={groups} secondaryNav={secondaryNav} foot={foot} isRail />
        </aside>
        <div className="md:pl-16">
          <TopBar
            siteName={siteName}
            homeHref={homeHref}
            search={search}
            action={action}
            user={user}
            mobileMenu={
              <MobileNav brand={<Brand siteName={siteName} href={homeHref} />}>
                <MenuBody groups={groups} secondaryNav={secondaryNav} foot={foot} />
              </MobileNav>
            }
          />
          <main id="main" className="min-w-0">
            <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</div>
          </main>
        </div>
      </div>
    </StaffProviders>
  );
}
