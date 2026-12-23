import type { NextConfig } from "next";

/*
  Security headers + Content-Security-Policy in two parts (from the reference app):
  - ENFORCED: directives that can't break a working page (no plugins, no <base>
    hijacking, forms only to this site, not framed by other sites)
  - REPORT-ONLY: the full allow-list; tighten it once reports are quiet
  The browser calls the API through /api (rewritten here), so cookies stay same-site.
*/

const isDev = process.env.NODE_ENV !== "production";
const apiUrl = process.env.API_URL ?? "http://localhost:4046";

const enforcedCsp = ["object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'"].join("; ");
const reportOnlyCsp = [
  "default-src 'self'",
  // wasm-unsafe-eval: the bill reader's OCR engine is WebAssembly, served from this site (ADR-0003)
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' ${isDev ? "'unsafe-eval'" : ""}`,
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${isDev ? "ws:" : ""} https://*.sentry.io`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
]
  .map((d) => d.replace(/\s+/g, " ").trim())
  .join("; ");

const nextConfig: NextConfig = {
  // Docker builds set NEXT_OUTPUT=standalone (a self-contained server); `next start` needs the default output
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
  outputFileTracingRoot: import.meta.dirname,
  poweredByHeader: false,
  reactStrictMode: true,
  typedRoutes: true,
  headers() {
    return Promise.resolve([
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          // The camera only for this site itself: scanning items at the counter (ADR-0005)
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: enforcedCsp },
          { key: "Content-Security-Policy-Report-Only", value: reportOnlyCsp },
        ],
      },
    ]);
  },
  rewrites() {
    return Promise.resolve([{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }]);
  },
};

export default nextConfig;
