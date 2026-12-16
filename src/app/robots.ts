import type { MetadataRoute } from "next";
import { isProduction, publicEnv } from "@/config/env";

/* Index production only; private areas are never crawled. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: isProduction ? { userAgent: "*", allow: "/", disallow: ["/dashboard", "/login", "/api/"] } : { userAgent: "*", disallow: "/" },
    sitemap: `${publicEnv.NEXT_PUBLIC_APP_URL}/sitemap.xml`,
  };
}
