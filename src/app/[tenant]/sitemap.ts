import type { MetadataRoute } from "next";
import { listPublicProjects } from "@/api/public/projects.api";
import { serverEnv } from "@/config/env";
import { tenantUrl } from "@/config/site";

/* Per-tenant sitemap (/sitemap.xml on the tenant's host; the middleware rewrites it here). */
export default async function sitemap({ params }: { params: Promise<{ tenant: string }> }): Promise<MetadataRoute.Sitemap> {
  const { tenant } = await params;
  const base = tenantUrl(tenant);
  const projects = await listPublicProjects(tenant, 1, { baseUrl: serverEnv().API_URL });
  return [{ url: `${base}/` }, ...projects.data.map((p) => ({ url: `${base}/projects/${p.id}`, lastModified: p.updatedAt }))];
}
