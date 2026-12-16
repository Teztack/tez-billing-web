import Link from "next/link";
import type { ReactNode } from "react";

/*
  Page frame: skip link, header with the site name, main landmark, footer.
  Generic: the site name, links and the right-hand slot are passed in
  (components never fetch). The frame is left out when printing.
*/

export interface ShellProps {
  siteName: string;
  nav: Array<{ href: string; label: string }>;
  /** Right-hand side of the header (e.g. who is signed in). */
  aside?: ReactNode;
  children: ReactNode;
}

export function SiteShell({ siteName, nav, aside, children }: ShellProps) {
  return (
    <>
      <a href="#main" className="no-print sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-card focus:bg-surface focus:p-2">
        Skip to content
      </a>
      <header className="no-print border-b border-line">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 p-4">
          <Link href="/" className="text-lg font-semibold text-fg">
            {siteName}
          </Link>
          <nav aria-label="Main">
            <ul className="flex flex-wrap gap-4">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href as never} className="text-fg underline-offset-4 hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {aside}
        </div>
      </header>
      <main id="main" className="mx-auto max-w-7xl p-4">
        {children}
      </main>
      <footer className="no-print mx-auto max-w-7xl border-t border-line p-4 text-sm text-muted">© {siteName}</footer>
    </>
  );
}
