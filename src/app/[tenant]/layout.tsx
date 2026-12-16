import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getSite } from "@/api/public/site.api";
import { SiteShell } from "@/components/layout/SiteShell";
import { serverEnv } from "@/config/env";
import { TenantProvider } from "@/context/tenant-context";
import { ApiError } from "@/lib/api-client";

const REVALIDATE_S = 60;

const NAV = [
  { href: "/pos", label: "Billing" },
  { href: "/bills", label: "Bills" },
  { href: "/catalog", label: "Catalog" },
  { href: "/settings", label: "Settings" },
  { href: "/support", label: "Help" },
];

/* A store: loads the tenant once (cached 60 s); unknown tenants are a 404. */
export default async function TenantLayout({ children, params }: { children: ReactNode; params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  const site = await getSite(tenant, { baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } }).catch((err: unknown) => {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  });
  return (
    <TenantProvider site={site}>
      <SiteShell siteName={site.name} nav={NAV}>
        {children}
      </SiteShell>
    </TenantProvider>
  );
}
