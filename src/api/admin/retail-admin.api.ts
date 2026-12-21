import { apiPath, request } from "@/lib/api-client";
import type { Paged } from "../types";
import type { WebsiteContent } from "../public/website.api";
import type { AttributeDefinition, Bill, Style, StyleWithVariants, StoreSettings } from "../retail.types";

/* Admin zone — owners / managers: catalog setup, stock in, settings, cancelling bills. */

const send = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export const listAttributes = async (slug: string) => (await request<{ data: AttributeDefinition[] }>(apiPath(slug, "admin", "/catalog/attributes"))).data;

export const installDomain = async (slug: string, domain: string) =>
  (await request<{ data: { added: number } }>(apiPath(slug, "admin", "/catalog/domains"), send("POST", { domain }))).data;

export const listStyles = (slug: string, page = 1, isArchived = false) =>
  request<Paged<Style>>(apiPath(slug, "admin", `/catalog/styles?page=${page}&pageSize=25${isArchived ? "&isArchived=true" : ""}`));

export const setStyleArchived = async (slug: string, id: string, isArchived: boolean) =>
  (await request<{ data: Style }>(apiPath(slug, "admin", `/catalog/styles/${encodeURIComponent(id)}`), send("PATCH", { isArchived }))).data;

export const deleteStyle = (slug: string, id: string) =>
  request<null>(apiPath(slug, "admin", `/catalog/styles/${encodeURIComponent(id)}`), { method: "DELETE" });

export const getStyle = async (slug: string, id: string) =>
  (await request<{ data: StyleWithVariants }>(apiPath(slug, "admin", `/catalog/styles/${encodeURIComponent(id)}`))).data;

export interface NewStyle {
  code: string;
  name: string;
  hsnCode: string;
  attributes: Record<string, string>;
  mrpMinor: number;
  priceMinor: number;
  costMinor?: number;
  grid: Record<string, string[]>;
}

export const createStyle = async (slug: string, style: NewStyle) =>
  (await request<{ data: StyleWithVariants }>(apiPath(slug, "admin", "/catalog/styles"), send("POST", style))).data;

export const receiveStock = async (
  slug: string,
  receipt: { supplier: string; reference?: string; lines: Array<{ variantId: string; qty: number; unitCostMinor?: number }> },
) => (await request<{ data: { receiptId: string; units: number } }>(apiPath(slug, "admin", "/store/stock/receipts"), send("POST", receipt))).data;

export const updateStoreSettings = async (slug: string, patch: Partial<StoreSettings>) =>
  (await request<{ data: StoreSettings }>(apiPath(slug, "admin", "/store/settings"), send("PATCH", patch))).data;

export const getWebsiteContent = async (slug: string) => (await request<{ data: WebsiteContent }>(apiPath(slug, "admin", "/website"))).data;

export const updateWebsiteContent = async (slug: string, patch: Partial<WebsiteContent>) =>
  (await request<{ data: WebsiteContent }>(apiPath(slug, "admin", "/website"), send("PATCH", patch))).data;

export const setStyleOnWebsite = async (slug: string, id: string, showOnWebsite: boolean) =>
  (await request<{ data: Style }>(apiPath(slug, "admin", `/catalog/styles/${encodeURIComponent(id)}`), send("PATCH", { showOnWebsite }))).data;

export const cancelBill = async (slug: string, id: string, reason: string) =>
  (await request<{ data: Bill }>(apiPath(slug, "admin", `/bills/${encodeURIComponent(id)}/cancel`), send("POST", { reason }))).data;

/** A flagged offline bill has been looked at: it leaves the "needs review" list. */
export const markBillReviewed = async (slug: string, id: string) =>
  (await request<{ data: Bill }>(apiPath(slug, "admin", `/bills/${encodeURIComponent(id)}/reviewed`), send("POST", {}))).data;

export interface ImportResult {
  stylesCreated: number;
  variantsCreated: number;
  piecesStocked: number;
  /** `row` is the position in the rows sent (1-based). */
  problems: Array<{ row: number; code: string; message: string }>;
}

export const importCatalog = async (slug: string, rows: unknown[], isDryRun: boolean) =>
  (await request<{ data: ImportResult }>(apiPath(slug, "admin", "/catalog/import"), send("POST", { rows, isDryRun }))).data;
