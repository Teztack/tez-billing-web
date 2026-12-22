import { NextResponse, type NextRequest } from "next/server";
import { hostTarget, normalizeHost } from "@/lib/tenant-host";

/*
  File: middleware.ts (edge runtime; reads process.env directly because the
  config module isn't edge-safe).
  Serves the right site for each host by rewriting the path (the URL in the
  browser never changes):
    acme.example.com/about  → /acme/about     app/[tenant]/about
    acme.com/about          → /acme/about     custom domain, via GET /api/resolve-host
    example.com/            → /               platform home
  Every path is prefixed here, so one tenant's pages can't be reached from another's host.
  Signed-out visitors to the store screens go to /login (the API checks everything again).
*/

const SESSION_COOKIES = ["tezretail.session_token", "__Secure-tezretail.session_token"];
const hasSession = (request: NextRequest) => SESSION_COOKIES.some((name) => Boolean(request.cookies.get(name)?.value));
// Every store screen is for signed-in staff (the API checks again on each call)
// Every staff screen (the (app) route group) needs a session; keep in step when a section is added
export const needsLogin = (pathname: string) =>
  /^\/(dashboard|support|pos|bills|returns|customers|catalog|stock|purchases|suppliers|dues|offers|read-bills|expenses|day-close|reports|settings)(\/|$)/.test(
    pathname,
  );

const API_URL = process.env.API_URL ?? "http://localhost:4046";
const PLATFORM_DOMAIN = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN ?? "";
const CUSTOM_TTL_MS = 300_000;
const MISS_TTL_MS = 30_000;
const customDomains = new Map<string, { slug: string | null; expires: number }>();

async function slugForCustomDomain(host: string): Promise<string | null> {
  const hit = customDomains.get(host);
  if (hit && hit.expires > Date.now()) return hit.slug;
  const slug = await fetch(`${API_URL}/api/resolve-host?host=${encodeURIComponent(host)}`)
    .then(async (r) => (r.ok ? ((await r.json()) as { data: { slug: string } }).data.slug : null))
    .catch(() => null);
  customDomains.set(host, { slug, expires: Date.now() + (slug ? CUSTOM_TTL_MS : MISS_TTL_MS) });
  return slug;
}

async function tenantOf(request: NextRequest): Promise<string | null> {
  const target = hostTarget(request.headers.get("x-forwarded-host") ?? request.headers.get("host"), PLATFORM_DOMAIN);
  if (target.kind === "tenant") return target.slug;
  if (target.kind === "custom") return slugForCustomDomain(normalizeHost(target.host) ?? target.host);
  return process.env.NODE_ENV === "production" ? null : (process.env.DEFAULT_TENANT_SLUG ?? null);
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (needsLogin(pathname) && !hasSession(request)) {
    const login = new URL("/login", request.url);
    login.searchParams.set("redirect", pathname + search);
    return NextResponse.redirect(login);
  }
  const slug = await tenantOf(request);
  if (!slug) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = `/${slug}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Everything except the API proxy, Next internals, the bill reader's OCR files (.gz, .mjs), robots.txt and static files
  matcher: ["/((?!api/|_next/|ocr/|robots\\.txt$|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|css|js|map|woff2?|txt)$).*)"],
};
