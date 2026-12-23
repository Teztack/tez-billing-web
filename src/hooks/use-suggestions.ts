"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { alsoBought, popularItems, usualItems } from "@/api/account/suggestions.api";

/* The counter's suggestions: best sellers (quick-pick grid), often bought with the bill's items, a customer's usual. */

const KEY = "suggestions";
const FIVE_MINUTES = 300_000;
/** At most this many of the bill's items are asked about (the latest added). */
const MAX_ASKED = 10;

export const usePopularItems = (slug: string) => useQuery({ queryKey: [KEY, slug, "popular"], queryFn: () => popularItems(slug), staleTime: FIVE_MINUTES });

export function useAlsoBought(slug: string, variantIds: string[]) {
  const ids = [...new Set(variantIds)].slice(-MAX_ASKED);
  return useQuery({
    queryKey: [KEY, slug, "also", ids],
    queryFn: () => alsoBought(slug, ids),
    enabled: ids.length > 0,
    staleTime: FIVE_MINUTES,
    placeholderData: keepPreviousData,
  });
}

export const useUsualItems = (slug: string, customerId: string | null) =>
  useQuery({
    queryKey: [KEY, slug, "usual", customerId],
    queryFn: () => usualItems(slug, customerId ?? ""),
    enabled: Boolean(customerId),
    staleTime: FIVE_MINUTES,
  });
