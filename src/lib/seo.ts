import type { Metadata } from "next";

/*
  File: lib/seo.ts — page metadata in one shape: title (with the site name),
  description, canonical URL and Open Graph, so every page is indexable the same way.

    export const metadata = pageMetadata({ title: "Projects", description: "…", path: "/" }, site);
*/

export interface SiteInfo {
  name: string;
  baseUrl: string;
}

export interface PageInfo {
  title: string;
  description: string;
  path: string;
  isIndexable?: boolean;
}

const MAX_DESCRIPTION = 160;

export function pageMetadata(page: PageInfo, site: SiteInfo): Metadata {
  const url = new URL(page.path, site.baseUrl).toString();
  const description = page.description.length > MAX_DESCRIPTION ? `${page.description.slice(0, MAX_DESCRIPTION - 1)}…` : page.description;
  return {
    title: `${page.title} | ${site.name}`,
    description,
    alternates: { canonical: url },
    openGraph: { title: page.title, description, url, siteName: site.name, type: "website" },
    robots: page.isIndexable === false ? { index: false, follow: false } : { index: true, follow: true },
  };
}
