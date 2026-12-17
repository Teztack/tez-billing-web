import { apiPath, request } from "@/lib/api-client";
import type { Paged } from "../types";

/* Admin zone — owners / managers: stock on hand and value, reorder levels, adjustments, counts, item history. */

export type StockShow = "all" | "low" | "out";
export type AdjustReason = "damaged" | "lost" | "found" | "other";

export interface StockRow {
  variantId: string;
  styleId: string;
  styleCode: string;
  styleName: string;
  category: string | null;
  axes: Record<string, string | number | boolean>;
  sku: string;
  barcode: string;
  onHand: number;
  reorderLevel: number;
  costMinor: number;
  priceMinor: number;
  mrpMinor: number;
  valueMinor: number;
  isLow: boolean;
  isOut: boolean;
}

export interface StockSummary {
  items: number;
  pieces: number;
  valueAtCostMinor: number;
  valueAtPriceMinor: number;
  lowCount: number;
  outCount: number;
}

export interface StockMovementEntry {
  id: string;
  at: string;
  kind: string;
  qtyDelta: number;
  unitCostMinor: number | null;
  refType: string | null;
  refId: string | null;
  refLabel: string;
  note: string;
  balanceAfter: number;
}

export interface Adjustment {
  id: string;
  kind: "adjustment" | "count";
  reason: string;
  note: string;
  createdAt: string;
}

export interface CountResult {
  adjustmentId: string | null;
  lines: Array<{ variantId: string; before: number; counted: number; delta: number }>;
}

const PAGE_SIZE = 50;
const admin = (slug: string, path: string) => apiPath(slug, "admin", path);
const send = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

export const listStock = (slug: string, filter: { q?: string; show?: StockShow; page?: number }) => {
  const params = new URLSearchParams({ page: String(filter.page ?? 1), pageSize: String(PAGE_SIZE) });
  if (filter.q) params.set("q", filter.q);
  if (filter.show && filter.show !== "all") params.set("show", filter.show);
  return request<Paged<StockRow>>(admin(slug, `/stock?${params.toString()}`));
};

export const getStockSummary = async (slug: string) => (await request<{ data: StockSummary }>(admin(slug, "/stock/summary"))).data;

export const getItemHistory = async (slug: string, variantId: string) =>
  (await request<{ data: { item: StockRow; entries: StockMovementEntry[] } }>(admin(slug, `/stock/items/${encodeURIComponent(variantId)}`))).data;

export const setReorderLevels = (slug: string, levels: Array<{ variantId: string; reorderLevel: number }>) =>
  request<null>(admin(slug, "/stock/reorder-levels"), send("PATCH", { levels }));

export const adjustStock = async (slug: string, input: { reason: AdjustReason; note?: string; lines: Array<{ variantId: string; qtyDelta: number }> }) =>
  (await request<{ data: Adjustment & { lines: unknown[] } }>(admin(slug, "/stock/adjustments"), send("POST", input))).data;

export const countStock = async (slug: string, input: { note?: string; lines: Array<{ variantId: string; countedQty: number }> }) =>
  (await request<{ data: CountResult }>(admin(slug, "/stock/counts"), send("POST", input))).data;

export const listAdjustments = (slug: string) => request<Paged<Adjustment & { netPieces: number }>>(admin(slug, `/stock/adjustments?pageSize=${PAGE_SIZE}`));
