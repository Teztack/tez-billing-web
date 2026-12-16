import type { MetadataRoute } from "next";
import { tenantUrl } from "@/config/site";

/* Per-tenant sitemap (/sitemap.xml on the tenant's host). The store's screens are private: only the sign-in page is listed. */
export default async function sitemap({ params }: { params: Promise<{ tenant: string }> }): Promise<MetadataRoute.Sitemap> {
  const { tenant } = await params;
  return [{ url: `${tenantUrl(tenant)}/login` }];
}
