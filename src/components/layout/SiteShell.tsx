import Link from "next/link";
import type { ReactNode } from "react";
import type { Icon } from "@/assets/icons";
import { Logo } from "./Logo";
import { NavLink } from "./NavLink";

/*
  Page frame: skip link, sticky header (logo, navigation with the current page marked), main landmark, footer.
  Generic: the site name and links are passed in (components never fetch).
*/

export interface NavItem {
  href: string;
  label: string;
  icon?: Icon;
}

export function SiteShell({ siteName, nav, children }: { siteName: string; nav: NavItem[]; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-surface-raised focus:px-3 focus:py-2 focus:shadow-pop"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <Link href="/" className="rounded-control">
            <Logo name={siteName} />
          </Link>
          <nav aria-label="Main" className="-mr-2 overflow-x-auto">
            <ul className="flex items-center gap-1">
              {nav.map(({ href, label, icon: IconComponent }) => (
                <li key={href}>
                  <NavLink href={href}>
                    {IconComponent ? <IconComponent aria-hidden className="size-4" /> : null}
                    <span>{label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
        {children}
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-6 text-sm text-subtle sm:px-6">
          <span>
            © {new Date().getFullYear()} {siteName}
          </span>
        </div>
      </footer>
    </div>
  );
}
