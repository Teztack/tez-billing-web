import Link from "next/link";
import type { CatalogCard } from "@/api/public/website.api";
import { CatalogIcon } from "@/assets/icons";
import { Card, EmptyState } from "@/components/ui";
import { priceRange } from "./storefront";

/* Product cards: name, brand, price (or range), sizes in stock. The whole card is the link to the item page. */

export function CatalogGrid({ cards }: { cards: CatalogCard[] }) {
  if (cards.length === 0) {
    return (
      <EmptyState title="Nothing here yet" icon={CatalogIcon}>
        New arrivals appear here soon. Visit us in store to see everything.
      </EmptyState>
    );
  }
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {cards.map((c) => (
        <Card key={c.code} as="li" padding="sm" isInteractive className="flex flex-col gap-4">
          <div aria-hidden className="grid aspect-4/3 place-items-center rounded-control bg-surface-sunken text-3xl font-semibold text-subtle">
            {c.name.slice(0, 1).toUpperCase()}
          </div>
          <div className="flex flex-1 flex-col gap-1">
            {c.brand ? <p className="text-xs text-subtle">{c.brand}</p> : null}
            <h3 className="font-semibold text-fg">
              <Link
                href={`/shop/${encodeURIComponent(c.code)}`}
                className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-card focus-visible:after:ring-2 focus-visible:after:ring-accent"
              >
                {c.name}
              </Link>
            </h3>
            <p className="text-sm font-medium text-fg tabular-nums">{priceRange(c)}</p>
            <p className="mt-auto pt-2 text-xs text-muted">{c.isInStock ? `Sizes: ${c.sizesInStock.join(", ") || "one size"}` : "Out of stock"}</p>
          </div>
        </Card>
      ))}
    </ul>
  );
}
