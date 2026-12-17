import Link from "next/link";
import type { CatalogCard, PublicWebsite } from "@/api/public/website.api";
import { CatalogIcon, MessageCircle } from "@/assets/icons";
import { buttonClasses, Card, LinkButton, SectionHeader } from "@/components/ui";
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
      <h1 id="soon-heading" className="text-3xl font-semibold text-fg">
        {name}
      </h1>
      <p className="text-muted">Our website is coming soon. Visit us in store.</p>
    </section>
  );
}

function Hero({ website }: { website: Published }) {
  return (
    <section aria-labelledby="store-heading" className="flex flex-col gap-6 py-6 sm:py-12">
      <h1 id="store-heading" className="max-w-3xl text-4xl font-semibold text-fg sm:text-5xl">
        {website.name}
      </h1>
      {website.tagline ? <p className="max-w-prose text-lg text-muted">{website.tagline}</p> : null}
      <div className="flex flex-wrap gap-3">
        <LinkButton href="/shop" variant="primary" icon={CatalogIcon}>
          Browse the shop
        </LinkButton>
        {website.whatsapp ? (
          <a href={whatsappLink(website.whatsapp, "Hi! I found you online.")} className={buttonClasses("secondary")}>
            <MessageCircle aria-hidden className="size-4" />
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
    <section id="contact" aria-labelledby="contact-heading" className="scroll-mt-24">
      <SectionHeader id="contact-heading" title="Visit us" description="Come in to try things on, or message us first." />
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <h3 className="mb-3 text-sm font-semibold text-fg">Address</h3>
          {website.address ? <p className="text-sm whitespace-pre-line text-fg">{website.address}</p> : null}
          {website.phone ? <p className="mt-2 text-sm text-fg tabular-nums">Phone: {website.phone}</p> : null}
          {links.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-4 text-sm">
              {links.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    className="font-medium text-accent underline underline-offset-4 hover:no-underline"
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </Card>
        <Card>
          <h3 className="mb-3 text-sm font-semibold text-fg">Opening hours</h3>
          {website.hours.length > 0 ? (
            <dl className="grid grid-cols-2 gap-1.5 text-sm">
              {website.hours.map((h) => (
                <div key={h.days} className="contents">
                  <dt className="text-muted">{h.days}</dt>
                  <dd className="text-fg tabular-nums">{h.hours}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted">Call us for today’s hours.</p>
          )}
        </Card>
      </div>
    </section>
  );
}

export function StoreHome({ website, featured }: { website: Published; featured: CatalogCard[] }) {
  return (
    <div className="flex flex-col gap-16">
      <Hero website={website} />
      {website.about ? (
        <section aria-labelledby="about-heading" className="max-w-prose">
          <SectionHeader id="about-heading" title="About us" />
          <p className="whitespace-pre-line text-muted">{website.about}</p>
        </section>
      ) : null}
      <section aria-labelledby="new-heading">
        <SectionHeader
          id="new-heading"
          title="In the shop"
          actions={
            <Link href="/shop" className="text-sm font-medium text-accent underline underline-offset-4 hover:no-underline">
              See everything
            </Link>
          }
        />
        <CatalogGrid cards={featured} />
      </section>
      <Contact website={website} />
    </div>
  );
}
