import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalogItem, getPublicWebsite, type CatalogItem } from "@/api/public/website.api";
import { serverEnv } from "@/config/env";
import { tenantUrl } from "@/config/site";
import { ItemPage } from "@/features/storefront/ItemPage";
import { priceRange } from "@/features/storefront/storefront";
import { ApiError } from "@/lib/api-client";
import { pageMetadata } from "@/lib/seo";

const REVALIDATE_S = 30;
const NOT_FOUND = 404;

type Props = { params: Promise<{ tenant: string; code: string }> };
const api = () => ({ baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } });

async function loadItem(tenant: string, code: string): Promise<CatalogItem> {
  try {
    return await getCatalogItem(tenant, decodeURIComponent(code), api());
  } catch (err) {
    if (err instanceof ApiError && err.status === NOT_FOUND) notFound();
    throw err;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant, code } = await params;
  const [item, website] = await Promise.all([loadItem(tenant, code), getPublicWebsite(tenant, api())]);
  return pageMetadata(
    { title: item.name, description: `${item.name} at ${website.name}, ${priceRange(item)}.`, path: `/shop/${code}` },
    { name: website.name, baseUrl: tenantUrl(tenant) },
  );
}

export default async function ItemRoute({ params }: Props) {
  const { tenant, code } = await params;
  const [item, website] = await Promise.all([loadItem(tenant, code), getPublicWebsite(tenant, api())]);
  return <ItemPage item={item} whatsapp={website.isPublished ? website.whatsapp : ""} />;
}
