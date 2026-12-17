import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicWebsite, listCatalog, listCategories } from "@/api/public/website.api";
import { serverEnv } from "@/config/env";
import { tenantUrl } from "@/config/site";
import { ShopPage } from "@/features/storefront/ShopPage";
import { pageMetadata } from "@/lib/seo";

const REVALIDATE_S = 30;

type Props = { params: Promise<{ tenant: string }>; searchParams: Promise<{ page?: string; category?: string; q?: string }> };
const api = () => ({ baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant } = await params;
  const website = await getPublicWebsite(tenant, api());
  return pageMetadata(
    { title: "Shop", description: `Clothes at ${website.name}: sizes and colours in stock today.`, path: "/shop" },
    { name: website.name, baseUrl: tenantUrl(tenant) },
  );
}

export default async function ShopRoute({ params, searchParams }: Props) {
  const { tenant } = await params;
  const { page, category, q } = await searchParams;
  const website = await getPublicWebsite(tenant, api());
  if (!website.isPublished) notFound();
  const pageNumber = Math.max(1, Number(page) || 1);
  const [catalog, categories] = await Promise.all([
    listCatalog(tenant, { page: pageNumber, category: category || undefined, q: q || undefined }, api()),
    listCategories(tenant, api()),
  ]);
  return <ShopPage cards={catalog.data} page={catalog.page} categories={categories} category={category || undefined} q={q || undefined} />;
}
