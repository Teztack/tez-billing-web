import Link from "next/link";
import type { CatalogCard, PublicWebsite } from "@/api/public/website.api";
import { CatalogGrid } from "./CatalogGrid";
import { whatsappLink } from "./storefront";

/*
  A store's home page: who they are, a few items from the shop, and how to reach
  them (address, phone, WhatsApp, hours, links). Before the owner publishes the
  website, a short "coming soon" page instead.
*/

type Published = Extract<PublicWebsite, { isPublished: true }>;

export function ComingSoon({ name }: { name: string }) {
  return (
    <section aria-labelledby="soon-heading" className="mx-auto flex max-w-xl flex-col items-center gap-3 py-24 text-center">
      <h1 id="soon-heading" className="text-3xl font-bold tracking-tight text-fg">
        {name}
      </h1>
      <p className="text-muted">Our website is coming soon. Visit us in store.</p>
    </section>
  );
}

function Hero({ website }: { website: Published }) {
  return (
    <section aria-labelledby="store-heading" className="rounded-card border border-line bg-surface p-8 shadow-sm md:p-12">
      <h1 id="store-heading" className="text-3xl font-bold tracking-tight text-fg md:text-5xl">
        {website.name}
      </h1>
      {website.tagline ? <p className="mt-3 max-w-2xl text-lg text-muted">{website.tagline}</p> : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/shop" className="inline-flex min-h-11 items-center rounded-lg bg-accent px-5 font-medium text-accent-fg hover:bg-accent/90">
          Browse the shop
        </Link>
        {website.whatsapp ? (
          <a
            href={whatsappLink(website.whatsapp, "Hi! I found you online.")}
            className="inline-flex min-h-11 items-center rounded-lg border border-line bg-surface px-5 font-medium text-fg hover:bg-surface-raised"
          >
            Message us on WhatsApp
          </a>
        ) : null}
      </div>
    </section>
  );
}

function Contact({ website }: { website: Published }) {
  const links = [
    { label: "Instagram", href: website.links.instagram },
    { label: "Facebook", href: website.links.facebook },
    { label: "Directions", href: website.links.mapsUrl },
  ].filter((l): l is { label: string; href: string } => Boolean(l.href));
  return (
    <section id="contact" aria-labelledby="contact-heading" className="grid gap-4 md:grid-cols-2">
      <div className="rounded-card border border-line bg-surface p-6 shadow-sm">
        <h2 id="contact-heading" className="mb-3 font-semibold text-fg">
          Visit us
        </h2>
        {website.address ? <p className="whitespace-pre-line text-sm text-fg">{website.address}</p> : null}
        {website.phone ? <p className="mt-2 text-sm text-fg">Phone: {website.phone}</p> : null}
        {links.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-3 text-sm">
            {links.map((l) => (
              <li key={l.label}>
                <a href={l.href} className="text-fg underline underline-offset-4" rel="noopener noreferrer" target="_blank">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <div className="rounded-card border border-line bg-surface p-6 shadow-sm">
        <h2 className="mb-3 font-semibold text-fg">Opening hours</h2>
        {website.hours.length > 0 ? (
          <dl className="grid grid-cols-2 gap-1 text-sm">
            {website.hours.map((h) => (
              <div key={h.days} className="contents">
                <dt className="text-muted">{h.days}</dt>
                <dd className="text-fg">{h.hours}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-muted">Call us for today&apos;s hours.</p>
        )}
      </div>
    </section>
  );
}

export function StoreHome({ website, featured }: { website: Published; featured: CatalogCard[] }) {
  return (
    <div className="flex flex-col gap-10">
      <Hero website={website} />
      {website.about ? (
        <section aria-labelledby="about-heading" className="max-w-3xl">
          <h2 id="about-heading" className="mb-2 text-xl font-semibold text-fg">
            About us
          </h2>
          <p className="whitespace-pre-line text-muted">{website.about}</p>
        </section>
      ) : null}
      <section aria-labelledby="new-heading" className="flex flex-col gap-4">
        <div className="flex items-end justify-between">
          <h2 id="new-heading" className="text-xl font-semibold text-fg">
            In the shop
          </h2>
          <Link href="/shop" className="text-sm text-fg underline underline-offset-4">
            See everything
          </Link>
        </div>
        <CatalogGrid cards={featured} />
      </section>
      <Contact website={website} />
    </div>
  );
}
