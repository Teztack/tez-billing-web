import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicWebsite } from "@/api/public/website.api";
import { PoweredByTeztack } from "@/components/brand/TeztackLogo";
import { NavLink } from "@/components/layout/NavLink";
import { StoreMark } from "@/components/layout/StoreMark";
import { LinkButton } from "@/components/ui";

/*
  The frame of a store's public website: skip link, a sticky header with the store's mark and name,
  Home / Shop / Contact (the current page marked), a quiet "Staff sign in", and a footer with contact
  details and "Powered by Teztack". The store's brand, not Teztack's, leads.
*/

const NAV = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/#contact", label: "Contact" },
];

function Header({ name, isPublished }: { name: string; isPublished: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 rounded-control font-semibold text-fg">
          <StoreMark name={name} />
          {name}
        </Link>
        <nav aria-label="Store" className="-mr-2 overflow-x-auto">
          <ul className="flex items-center gap-1">
            {isPublished
              ? NAV.map((item) => (
                  <li key={item.href}>
                    <NavLink href={item.href} isExact={item.href === "/"}>
                      {item.label}
                    </NavLink>
                  </li>
                ))
              : null}
            <li className="pl-2">
              <LinkButton href="/login" variant="secondary" size="sm">
                Staff sign in
              </LinkButton>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

function Footer({ website, platformUrl }: { website: PublicWebsite; platformUrl?: string }) {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          © {new Date().getFullYear()} {website.name}
          {website.isPublished && website.phone ? ` · ${website.phone}` : ""}
        </p>
        <PoweredByTeztack href={platformUrl} />
      </div>
    </footer>
  );
}

export function StoreFrame({ website, platformUrl, children }: { website: PublicWebsite; platformUrl?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-control focus:bg-surface-raised focus:px-3 focus:py-2 focus:shadow-pop"
      >
        Skip to content
      </a>
      <Header name={website.name} isPublished={website.isPublished} />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
        {children}
      </main>
      <Footer website={website} platformUrl={platformUrl} />
    </div>
  );
}
