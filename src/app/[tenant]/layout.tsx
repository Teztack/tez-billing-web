import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getSite } from "@/api/public/projects.api";
import { SiteShell } from "@/components/layout/SiteShell";
import { serverEnv } from "@/config/env";
import { TenantProvider } from "@/context/tenant-context";
import { ApiError } from "@/lib/api-client";

const REVALIDATE_S = 60;

/* A tenant's site: loads the tenant once (cached 60 s); unknown tenants are a 404. */
export default async function TenantLayout({ children, params }: { children: ReactNode; params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  const site = await getSite(tenant, { baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } }).catch((err: unknown) => {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  });
  return (
    <TenantProvider site={site}>
      <SiteShell
        siteName={site.name}
        nav={[
          { href: "/", label: "Projects" },
          { href: "/dashboard", label: "My projects" },
        ]}
      >
        {children}
      </SiteShell>
    </TenantProvider>
  );
}
