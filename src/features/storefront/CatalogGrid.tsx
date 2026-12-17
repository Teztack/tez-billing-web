import Link from "next/link";
import type { CatalogCard } from "@/api/public/website.api";
import { priceRange } from "./storefront";

/* Product cards: name, brand, price (or range), sizes in stock. A link to the item page. */

export function CatalogGrid({ cards }: { cards: CatalogCard[] }) {
  if (cards.length === 0)
    return (
      <p className="rounded-card border border-dashed border-line bg-surface p-10 text-center text-sm text-muted">Nothing here yet — visit us in store.</p>
    );
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {cards.map((c) => (
        <li key={c.code}>
          <Link
            href={`/shop/${encodeURIComponent(c.code)}`}
            className="flex h-full flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-sm hover:border-fg"
          >
            <div aria-hidden="true" className="flex aspect-[4/3] items-center justify-center rounded-lg bg-surface-raised text-3xl font-bold text-muted">
              {c.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="flex flex-1 flex-col gap-1">
              {c.brand ? <p className="text-xs uppercase tracking-wide text-muted">{c.brand}</p> : null}
              <h3 className="font-semibold text-fg">{c.name}</h3>
              <p className="text-sm font-medium text-fg">{priceRange(c)}</p>
              <p className="mt-auto pt-2 text-xs text-muted">{c.isInStock ? `Sizes: ${c.sizesInStock.join(", ") || "one size"}` : "Out of stock"}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
