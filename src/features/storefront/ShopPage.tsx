import type { CatalogCard } from "@/api/public/website.api";
import type { PageInfo } from "@/api/types";
import { SearchIcon } from "@/assets/icons";
import { Button, Field, LinkButton, PageHeader, Select } from "@/components/ui";
import { CatalogGrid } from "./CatalogGrid";

/*
  The shop: category and search filters (a plain GET form — works without
  JavaScript, and the filters live in the URL), the product grid and pages.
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
      <Select label="Category" name="category" defaultValue={category ?? ""} className="w-48">
        <option value="">All</option>
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </Select>
      <div className="min-w-48 flex-1">
        <Field label="Search" name="q" type="search" placeholder="Kurta, KRT-101…" icon={SearchIcon} defaultValue={q} />
      </div>
      <Button type="submit" variant="secondary">
        Show
      </Button>
    </form>
  );
}

export function ShopPage({ cards, page, categories, category, q }: ShopProps) {
  return (
    <div>
      <PageHeader title={category ?? "Shop"} description="What’s in the store now. Ask us on WhatsApp about any piece." />
      <div className="flex flex-col gap-8">
        <Filters categories={categories} category={category} q={q} />
        <CatalogGrid cards={cards} />
        {page.totalPages > 1 ? (
          <nav aria-label="Pages" className="flex items-center justify-between gap-4">
            <p className="text-sm text-subtle tabular-nums">
              Page {page.page} of {page.totalPages}
            </p>
            <div className="flex gap-2">
              {page.page > 1 ? (
                <LinkButton href={pageHref(page.page - 1, category, q)} size="sm">
                  Previous
                </LinkButton>
              ) : null}
              {page.page < page.totalPages ? (
                <LinkButton href={pageHref(page.page + 1, category, q)} size="sm">
                  Next
                </LinkButton>
              ) : null}
            </div>
          </nav>
        ) : null}
      </div>
    </div>
  );
}
