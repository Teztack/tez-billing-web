import type { ReactNode } from "react";
import { getPublicWebsite } from "@/api/public/website.api";
import { serverEnv } from "@/config/env";
import { platformUrl } from "@/config/site";
import { StoreFrame } from "@/features/storefront/StoreFrame";

const REVALIDATE_S = 30;

/* A store's public website: open to everyone (no sign-in). */
export default async function SiteLayout({ children, params }: { children: ReactNode; params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  const website = await getPublicWebsite(tenant, { baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } });
  return (
    <StoreFrame website={website} platformUrl={platformUrl()}>
      {children}
    </StoreFrame>
  );
}
