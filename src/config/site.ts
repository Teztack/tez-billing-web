import { publicEnv } from "@/config/env";
import { tenantSiteUrl } from "@/lib/tenant-host";

/* Site identity used in metadata, sitemaps and the header. */

const DEV_PORT = "3046";

export const tenantUrl = (slug: string): string => tenantSiteUrl(slug, publicEnv.NEXT_PUBLIC_PLATFORM_DOMAIN, DEV_PORT);

/** Teztack's platform home (the address without a store). */
export const platformUrl = (): string => {
  const domain = publicEnv.NEXT_PUBLIC_PLATFORM_DOMAIN;
  return domain ? `https://${domain}` : `http://localhost:${DEV_PORT}`;
};
