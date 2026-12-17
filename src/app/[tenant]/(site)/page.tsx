import type { Metadata } from "next";
import { getPublicWebsite, listCatalog } from "@/api/public/website.api";
import { serverEnv } from "@/config/env";
import { tenantUrl } from "@/config/site";
import { ComingSoon, StoreHome } from "@/features/storefront/StoreHome";
import { pageMetadata } from "@/lib/seo";

const REVALIDATE_S = 30;
const FEATURED = 8;

type Props = { params: Promise<{ tenant: string }> };
const api = () => ({ baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant } = await params;
  const website = await getPublicWebsite(tenant, api());
  const description = website.isPublished && website.tagline ? website.tagline : `${website.name} — clothing store.`;
  return pageMetadata({ title: website.name, description, path: "/" }, { name: website.name, baseUrl: tenantUrl(tenant) });
}

/* The store's home page (its brand website). Staff screens are at /pos and friends. */
export default async function StoreHomePage({ params }: Props) {
  const { tenant } = await params;
  const website = await getPublicWebsite(tenant, api());
  if (!website.isPublished) return <ComingSoon name={website.name} />;
  const catalog = await listCatalog(tenant, { page: 1 }, api());
  return <StoreHome website={website} featured={catalog.data.slice(0, FEATURED)} />;
}
