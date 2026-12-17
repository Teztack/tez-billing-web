import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicWebsite } from "@/api/public/website.api";
import { PoweredByTeztack } from "@/components/brand/TeztackLogo";

/*
  The frame of a store's public website: the store's name, Home / Shop /
  Contact, a quiet "Staff sign in", and a footer with contact details and
  "Powered by Teztack". The store's brand, not Teztack's, leads.
*/

function Header({ name, isPublished }: { name: string; isPublished: boolean }) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 p-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold text-fg">
          <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-md bg-accent text-sm font-bold text-accent-fg">
            {name.slice(0, 1).toUpperCase()}
          </span>
          {name}
        </Link>
        <nav aria-label="Store" className="flex items-center gap-5 text-sm">
          {isPublished ? (
            <>
              <Link href="/" className="text-fg hover:underline">
                Home
              </Link>
              <Link href="/shop" className="text-fg hover:underline">
                Shop
              </Link>
              <Link href="/#contact" className="text-fg hover:underline">
                Contact
              </Link>
            </>
          ) : null}
          <Link href="/login" className="rounded-lg border border-line px-3 py-1.5 text-muted hover:text-fg">
            Staff sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}

function Footer({ website, platformUrl }: { website: PublicWebsite; platformUrl?: string }) {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 p-6 text-sm text-muted">
        {website.isPublished ? (
          <p>
            {website.name}
            {website.address ? ` · ${website.address}` : ""}
            {website.phone ? ` · ${website.phone}` : ""}
          </p>
        ) : null}
        <PoweredByTeztack href={platformUrl} />
      </div>
    </footer>
  );
}

export function StoreFrame({ website, platformUrl, children }: { website: PublicWebsite; platformUrl?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-page">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded-card focus:bg-surface focus:p-2">
        Skip to content
      </a>
      <Header name={website.name} isPublished={website.isPublished} />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-6">
        {children}
      </main>
      <Footer website={website} platformUrl={platformUrl} />
    </div>
  );
}
