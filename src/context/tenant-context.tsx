"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Site } from "@/api/types";

/* The tenant this page belongs to, set once by app/[tenant]/layout.tsx. */

const TenantContext = createContext<Site | null>(null);

export function TenantProvider({ site, children }: { site: Site; children: ReactNode }) {
  return <TenantContext.Provider value={site}>{children}</TenantContext.Provider>;
}

/** For client components that need the tenant (name, timezone, slug). @public */
export function useTenant(): Site {
  const site = useContext(TenantContext);
  if (!site) throw new Error("useTenant() outside a tenant page");
  return site;
}
