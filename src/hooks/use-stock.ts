"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adjustStock,
  countStock,
  getItemHistory,
  getStockSummary,
  listAdjustments,
  listStock,
  setReorderLevels,
  type AdjustReason,
  type StockShow,
} from "@/api/admin/stock.api";

/* React Query hooks for the stock screens. Every change refetches stock and adjustments. */

const STOCK = "stock";

function useRefresh(slug: string) {
  const client = useQueryClient();
  return () => Promise.all([STOCK, "adjustments", "styles"].map((key) => client.invalidateQueries({ queryKey: [key, slug] })));
}

export const useStock = (slug: string, filter: { q?: string; show?: StockShow; page?: number }) =>
  useQuery({ queryKey: [STOCK, slug, "list", filter], queryFn: () => listStock(slug, filter), placeholderData: keepPreviousData });

export const useStockSummary = (slug: string) => useQuery({ queryKey: [STOCK, slug, "summary"], queryFn: () => getStockSummary(slug) });

export const useItemHistory = (slug: string, variantId: string) =>
  useQuery({ queryKey: [STOCK, slug, "item", variantId], queryFn: () => getItemHistory(slug, variantId) });

export const useAdjustments = (slug: string) => useQuery({ queryKey: ["adjustments", slug], queryFn: () => listAdjustments(slug) });

export function useSetReorderLevel(slug: string) {
  const refresh = useRefresh(slug);
  return useMutation({ mutationFn: (v: { variantId: string; reorderLevel: number }) => setReorderLevels(slug, [v]), onSuccess: refresh });
}

export function useAdjustStock(slug: string) {
  const refresh = useRefresh(slug);
  return useMutation({
    mutationFn: (input: { reason: AdjustReason; note?: string; lines: Array<{ variantId: string; qtyDelta: number }> }) => adjustStock(slug, input),
    onSuccess: refresh,
  });
}

export function useCountStock(slug: string) {
  const refresh = useRefresh(slug);
  return useMutation({
    mutationFn: (input: { note?: string; lines: Array<{ variantId: string; countedQty: number }> }) => countStock(slug, input),
    onSuccess: refresh,
  });
}
