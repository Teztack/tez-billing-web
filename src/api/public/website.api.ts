import { apiPath, request, type RequestOptions } from "@/lib/api-client";
import type { Paged } from "../types";

/* Public zone: a store's website. Server components pass { baseUrl } (API_URL). */

export interface OpeningHours {
  days: string;
  hours: string;
}

export interface SocialLinks {
  instagram?: string;
  facebook?: string;
  mapsUrl?: string;
}

export interface WebsiteContent {
  isPublished: boolean;
  tagline: string;
  about: string;
  whatsapp: string;
  hours: OpeningHours[];
  links: SocialLinks;
}

export type PublicWebsite = { isPublished: false; name: string } | (WebsiteContent & { isPublished: true; name: string; address: string; phone: string });

export interface CatalogCard {
  code: string;
  name: string;
  category: string | null;
  brand: string | null;
  minPriceMinor: number;
  maxPriceMinor: number;
  mrpMinor: number;
  sizesInStock: string[];
  colorsInStock: string[];
  isInStock: boolean;
}

export interface CatalogItem extends CatalogCard {
  attributes: Record<string, string | number | boolean>;
  variants: Array<{ axes: Record<string, string | number | boolean>; priceMinor: number; mrpMinor: number; isInStock: boolean }>;
}

export const getPublicWebsite = async (slug: string, options?: RequestOptions) =>
  (await request<{ data: PublicWebsite }>(apiPath(slug, "public", "/website"), options)).data;

export function listCatalog(slug: string, query: { page?: number; category?: string; q?: string }, options?: RequestOptions) {
  const params = new URLSearchParams({ page: String(query.page ?? 1), pageSize: "24" });
  if (query.category) params.set("category", query.category);
  if (query.q) params.set("q", query.q);
  return request<Paged<CatalogCard>>(apiPath(slug, "public", `/website/catalog?${params.toString()}`), options);
}

export const listCategories = async (slug: string, options?: RequestOptions) =>
  (await request<{ data: string[] }>(apiPath(slug, "public", "/website/categories"), options)).data;

export const getCatalogItem = async (slug: string, code: string, options?: RequestOptions) =>
  (await request<{ data: CatalogItem }>(apiPath(slug, "public", `/website/item?code=${encodeURIComponent(code)}`), options)).data;
