import Link from "next/link";
import type { ReactNode } from "react";
import type { Icon } from "@/assets/icons";
import { MobileNav } from "./MobileNav";
import { NavLink } from "./NavLink";
import { StaffProviders } from "./StaffProviders";
import { StoreMark } from "./StoreMark";

/*
  The staff app frame (ADR-0004): a sidebar with the store, the menu in groups (Sell, Customers, Stock, Money), then
  at its foot Help, Settings, the signed-in person and, at the very bottom, the maker's line. The sidebar stays put
  while the page scrolls. On phones it becomes a top bar whose menu button opens the same sidebar as a sheet.
  Generic: groups, icons, the user card and the foot are passed in (components never fetch).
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
  groups: NavGroup[];
  secondaryNav: NavItem[];
  user?: ReactNode;
  /** The very bottom of the sidebar ("Powered by Teztack"). */
  foot?: ReactNode;
  children: ReactNode;
}

function NavItems({ items }: { items: NavItem[] }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map(({ href, label, icon: IconComponent }) => (
        <li key={href}>
          <NavLink href={href} look="side">
            <IconComponent aria-hidden className="size-4" />
            <span>{label}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

function Brand({ siteName }: { siteName: string }) {
  return (
    <Link href="/pos" className="flex min-w-0 items-center gap-2.5 rounded-control px-1">
      <StoreMark name={siteName} />
      <span className="block min-w-0 truncate text-sm font-semibold text-fg">{siteName}</span>
    </Link>
  );
}

function Sidebar({ groups, secondaryNav, user, foot }: Omit<AppShellProps, "siteName" | "children">) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <nav aria-label="Main" className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        <div className="flex flex-col gap-5">
          {groups.map((g) => (
            <section key={g.label} aria-label={g.label}>
              <h2 className="mb-1 px-3 text-xs font-medium text-subtle">{g.label}</h2>
              <NavItems items={g.items} />
            </section>
          ))}
        </div>
      </nav>
      <div className="flex flex-col gap-3 border-t border-line pt-3">
        <nav aria-label="More">
          <NavItems items={secondaryNav} />
        </nav>
        {user}
        {foot ? <div className="pt-1">{foot}</div> : null}
      </div>
    </div>
  );
}

export function AppShell({ siteName, groups, secondaryNav, user, foot, children }: AppShellProps) {
  const sidebar = <Sidebar groups={groups} secondaryNav={secondaryNav} user={user} foot={foot} />;
  return (
    <StaffProviders>
      <div className="min-h-dvh md:flex">
        <a
          href="#main"
          className="no-print sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-surface-raised focus:px-3 focus:py-2 focus:shadow-pop"
        >
          Skip to content
        </a>
        <MobileNav brand={<Brand siteName={siteName} />}>{sidebar}</MobileNav>
        <aside className="no-print sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-5 border-r border-line bg-surface p-4 md:flex">
          <Brand siteName={siteName} />
          {sidebar}
        </aside>
        <main id="main" className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
        </main>
      </div>
    </StaffProviders>
  );
}
