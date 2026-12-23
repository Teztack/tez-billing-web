import type { LookupItem } from "@/api/retail.types";
import { apiPath, request } from "@/lib/api-client";

/* Counter suggestions from the store's own sales (API: GET /account/catalog/popular | also-bought | usual). */

const counter = (slug: string, path: string) => apiPath(slug, "account", `/catalog${path}`);

export const popularItems = async (slug: string, limit = 12) => (await request<{ data: LookupItem[] }>(counter(slug, `/popular?limit=${limit}`))).data;

export const alsoBought = async (slug: string, variantIds: string[], limit = 6) =>
  (await request<{ data: LookupItem[] }>(counter(slug, `/also-bought?ids=${variantIds.join(",")}&limit=${limit}`))).data;

export const usualItems = async (slug: string, customerId: string, limit = 6) =>
  (await request<{ data: LookupItem[] }>(counter(slug, `/usual?customerId=${encodeURIComponent(customerId)}&limit=${limit}`))).data;
