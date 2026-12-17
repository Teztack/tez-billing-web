import Link from "next/link";
import type { CatalogCard } from "@/api/public/website.api";
import type { PageInfo } from "@/api/types";
import { inputClass } from "@/components/ui/TextInput";
import { CatalogGrid } from "./CatalogGrid";

/*
  The shop: category and search filters (a plain GET form — works without
  JavaScript), the product grid and pages.
*/

interface ShopProps {
  cards: CatalogCard[];
  page: PageInfo;
  categories: string[];
  category?: string;
  q?: string;
}

const pageHref = (page: number, category?: string, q?: string) => {
  const params = new URLSearchParams({ page: String(page) });
  if (category) params.set("category", category);
  if (q) params.set("q", q);
  return `/shop?${params.toString()}`;
};

function Filters({ categories, category, q }: Pick<ShopProps, "categories" | "category" | "q">) {
  return (
    <form method="get" action="/shop" className="flex flex-wrap items-end gap-3" aria-label="Filter the shop">
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted">Category</span>
        <select name="category" defaultValue={category ?? ""} className={`${inputClass} w-48`}>
          <option value="">All</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-1 flex-col gap-1.5">
        <span className="text-xs font-medium text-muted">Search</span>
        <input name="q" defaultValue={q ?? ""} placeholder="Kurta, KRT-101…" className={inputClass} />
      </label>
      <button type="submit" className="min-h-10 rounded-lg bg-accent px-4 text-sm font-medium text-accent-fg hover:bg-accent/90">
        Show
      </button>
    </form>
  );
}

export function ShopPage({ cards, page, categories, category, q }: ShopProps) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight text-fg">{category ?? "Shop"}</h1>
      <Filters categories={categories} category={category} q={q} />
      <CatalogGrid cards={cards} />
      {page.totalPages > 1 ? (
        <nav aria-label="Pages" className="flex items-center gap-3 text-sm">
          {page.page > 1 ? (
            <Link href={pageHref(page.page - 1, category, q)} className="text-fg underline">
              Previous
            </Link>
          ) : null}
          <span className="text-muted">
            Page {page.page} of {page.totalPages}
          </span>
          {page.page < page.totalPages ? (
            <Link href={pageHref(page.page + 1, category, q)} className="text-fg underline">
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
