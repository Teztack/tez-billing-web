import type { MetadataRoute } from "next";
import { getPublicWebsite, listCatalog } from "@/api/public/website.api";
import { serverEnv } from "@/config/env";
import { tenantUrl } from "@/config/site";

/* Per-tenant sitemap (/sitemap.xml on the store's host): its public website once published. Staff screens are private. */
export default async function sitemap({ params }: { params: Promise<{ tenant: string }> }): Promise<MetadataRoute.Sitemap> {
  const { tenant } = await params;
  const base = tenantUrl(tenant);
  const api = { baseUrl: serverEnv().API_URL };
  const website = await getPublicWebsite(tenant, api);
  if (!website.isPublished) return [{ url: `${base}/` }];
  const catalog = await listCatalog(tenant, { page: 1 }, api);
  return [{ url: `${base}/` }, { url: `${base}/shop` }, ...catalog.data.map((c) => ({ url: `${base}/shop/${encodeURIComponent(c.code)}` }))];
}
