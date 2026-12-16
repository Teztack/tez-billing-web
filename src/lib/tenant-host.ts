/*
  File: lib/tenant-host.ts — which site a hostname serves. No imports: used by the
  middleware (edge runtime) and by server and client code.

    acme.example.com  → tenant "acme"     (NEXT_PUBLIC_PLATFORM_DOMAIN=example.com)
    acme.localhost    → tenant "acme"     (local development)
    example.com       → platform home
    acme.com          → custom domain (looked up through GET /api/resolve-host)
*/

export type HostTarget = { kind: "tenant"; slug: string } | { kind: "root" } | { kind: "custom"; host: string };

const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/;
const RESERVED = new Set(["www", "admin", "api", "app"]);

export function normalizeHost(raw: string | null | undefined): string | null {
  const value = (raw ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  if (!value) return null;
  return value.startsWith("[") ? value : value.split(":")[0] || null;
}

export function hostTarget(rawHost: string | null | undefined, platformDomain: string): HostTarget {
  const host = normalizeHost(rawHost);
  if (!host) return { kind: "root" };
  for (const base of [platformDomain.trim().toLowerCase(), "localhost"].filter(Boolean)) {
    if (host === base) return { kind: "root" };
    if (!host.endsWith(`.${base}`)) continue;
    const sub = host.slice(0, -(base.length + 1));
    return SLUG_RE.test(sub) && !RESERVED.has(sub) ? { kind: "tenant", slug: sub } : { kind: "root" };
  }
  if (/^[\d.]+$/.test(host) || host.startsWith("[")) return { kind: "root" };
  return { kind: "custom", host };
}

/** Public URL of a tenant site: https://<slug>.<domain>, or http://<slug>.localhost:<port> in development. */
export function tenantSiteUrl(slug: string, platformDomain: string, devPort: string): string {
  return platformDomain ? `https://${slug}.${platformDomain}` : `http://${slug}.localhost:${devPort}`;
}
