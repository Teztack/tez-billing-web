import Link from "next/link";
import type { CatalogItem } from "@/api/public/website.api";
import { formatInr } from "@/lib/retail";
import { askAboutItem, priceRange, whatsappLink } from "./storefront";

/*
  One item: details, price, and each size/colour with "In stock" or "Sold out"
  (never how many). Customers ask about it on WhatsApp or visit the store.
*/

const variantName = (axes: CatalogItem["variants"][number]["axes"]) => Object.values(axes).map(String).join(" / ") || "One size";

const DETAIL_KEYS = ["brand", "category", "fabric", "season", "gender", "collection"];

export function ItemPage({ item, whatsapp }: { item: CatalogItem; whatsapp: string }) {
  const details = DETAIL_KEYS.filter((k) => item.attributes[k] !== undefined).map((k) => [k, String(item.attributes[k])] as const);
  return (
    <article aria-labelledby="item-heading" className="grid gap-8 md:grid-cols-2">
      <div
        aria-hidden="true"
        className="flex aspect-square items-center justify-center rounded-card border border-line bg-surface text-7xl font-bold text-muted"
      >
        {item.name.slice(0, 1).toUpperCase()}
      </div>
      <div className="flex flex-col gap-4">
        <Link href="/shop" className="text-sm text-muted hover:text-fg">
          ← Back to the shop
        </Link>
        <h1 id="item-heading" className="text-3xl font-bold tracking-tight text-fg">
          {item.name}
        </h1>
        <p className="text-xl font-semibold text-fg">
          {priceRange(item)}
          {item.mrpMinor > item.maxPriceMinor ? <span className="ml-2 text-sm font-normal text-muted line-through">MRP {formatInr(item.mrpMinor)}</span> : null}
        </p>
        <section aria-labelledby="sizes-heading">
          <h2 id="sizes-heading" className="mb-2 text-sm font-semibold text-fg">
            Sizes and colours
          </h2>
          <ul className="flex flex-wrap gap-2">
            {item.variants.map((v) => (
              <li
                key={variantName(v.axes)}
                className={`rounded-full border px-3 py-1 text-sm ${v.isInStock ? "border-fg text-fg" : "border-line text-muted line-through"}`}
              >
                {variantName(v.axes)}
                <span className="sr-only">{v.isInStock ? " — in stock" : " — sold out"}</span>
              </li>
            ))}
          </ul>
        </section>
        {details.length > 0 ? (
          <dl className="grid grid-cols-2 gap-1 text-sm">
            {details.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="capitalize text-muted">{k}</dt>
                <dd className="text-fg">{v}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        <p className="text-xs text-muted">Style code {item.code}</p>
        {whatsapp ? (
          <a
            href={whatsappLink(whatsapp, askAboutItem(item.name, item.code))}
            className="inline-flex min-h-11 w-fit items-center rounded-lg bg-accent px-5 font-medium text-accent-fg hover:bg-accent/90"
          >
            Ask about this on WhatsApp
          </a>
        ) : (
          <p className="text-sm text-muted">Visit us in store to try it on.</p>
        )}
      </div>
    </article>
  );
}
