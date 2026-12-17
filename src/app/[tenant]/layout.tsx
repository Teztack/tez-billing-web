import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getSite } from "@/api/public/site.api";
import { serverEnv } from "@/config/env";
import { TenantProvider } from "@/context/tenant-context";
import { ApiError } from "@/lib/api-client";

const REVALIDATE_S = 60;
const NOT_FOUND = 404;
const UNPROCESSABLE = 422;

/*
  A store: loads the tenant once (cached 60 s); unknown tenants are a 404.
  The frame comes from the route groups: (app) = staff screens with the sidebar,
  (auth) = sign-in pages.
*/
export default async function TenantLayout({ children, params }: { children: ReactNode; params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  const site = await getSite(tenant, { baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } }).catch((err: unknown) => {
    // 404: no such store. 422: not even a valid store name (e.g. a browser asking for /favicon.ico)
    if (err instanceof ApiError && (err.status === NOT_FOUND || err.status === UNPROCESSABLE)) notFound();
    throw err;
  });
  return <TenantProvider site={site}>{children}</TenantProvider>;
}
