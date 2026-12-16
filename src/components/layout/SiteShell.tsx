import Link from "next/link";
import type { ReactNode } from "react";

/*
  Page frame: skip link, header with the site name, main landmark, footer.
  Generic: the site name and links are passed in (components never fetch).
*/

export function SiteShell({ siteName, nav, children }: { siteName: string; nav: Array<{ href: string; label: string }>; children: ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-card focus:bg-surface focus:p-2">
        Skip to content
      </a>
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 p-4">
          <Link href="/" className="text-lg font-semibold text-fg">
            {siteName}
          </Link>
          <nav aria-label="Main">
            <ul className="flex gap-4">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href as never} className="text-fg underline-offset-4 hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-5xl p-4">
        {children}
      </main>
      <footer className="mx-auto max-w-5xl border-t border-line p-4 text-sm text-muted">© {siteName}</footer>
    </>
  );
}
