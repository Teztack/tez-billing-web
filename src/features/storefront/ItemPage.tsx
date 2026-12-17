import Link from "next/link";
import type { CatalogItem } from "@/api/public/website.api";
import { ArrowLeft, MessageCircle } from "@/assets/icons";
import { Badge, buttonClasses } from "@/components/ui";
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
    <article aria-labelledby="item-heading" className="flex flex-col gap-8">
      <Link href="/shop" className="inline-flex w-fit items-center gap-1.5 rounded-control text-sm text-muted transition-colors hover:text-fg">
        <ArrowLeft aria-hidden className="size-4" />
        Shop
      </Link>
      <div className="grid gap-10 md:grid-cols-2">
        <div aria-hidden className="grid aspect-square place-items-center rounded-card border border-line bg-surface-sunken text-7xl font-semibold text-subtle">
          {item.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 id="item-heading" className="text-3xl font-semibold text-fg">
              {item.name}
            </h1>
            <p className="text-xl font-semibold text-fg tabular-nums">
              {priceRange(item)}
              {item.mrpMinor > item.maxPriceMinor ? (
                <span className="ml-2 text-sm font-normal text-muted line-through">MRP {formatInr(item.mrpMinor)}</span>
              ) : null}
            </p>
          </div>
          <section aria-labelledby="sizes-heading">
            <h2 id="sizes-heading" className="mb-3 text-sm font-semibold text-fg">
              Sizes and colours
            </h2>
            <ul className="flex flex-wrap gap-2">
              {item.variants.map((v) => (
                <li key={variantName(v.axes)}>
                  <Badge tone={v.isInStock ? "accent" : "neutral"}>
                    <span className={v.isInStock ? undefined : "line-through"}>{variantName(v.axes)}</span>
                    <span className="sr-only">{v.isInStock ? " — in stock" : " — sold out"}</span>
                  </Badge>
                </li>
              ))}
            </ul>
          </section>
          {details.length > 0 ? (
            <dl className="grid grid-cols-2 gap-1.5 text-sm">
              {details.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted capitalize">{k}</dt>
                  <dd className="text-fg">{v}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <p className="text-xs text-subtle">Style code {item.code}</p>
          {whatsapp ? (
            <a href={whatsappLink(whatsapp, askAboutItem(item.name, item.code))} className={buttonClasses("primary", "md", "w-fit")}>
              <MessageCircle aria-hidden className="size-4" />
              Ask about this on WhatsApp
            </a>
          ) : (
            <p className="text-sm text-muted">Visit us in store to try it on.</p>
          )}
        </div>
      </div>
    </article>
  );
}
