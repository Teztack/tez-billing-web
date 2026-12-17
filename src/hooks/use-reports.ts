"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getDiscounts, getGst, getPayments, getReturnReasons, getSalesByDay, getSummary, getTopItems, type Range, type TopBy } from "@/api/admin/reports.api";

/* React Query hooks for the reports dashboard; the previous figures stay on screen while a new period loads. */

const options = { placeholderData: keepPreviousData, staleTime: 30_000 } as const;
const key = (slug: string, name: string, range: Range, ...rest: string[]) => ["reports", slug, name, range.from, range.to, ...rest];

export const useSummary = (slug: string, range: Range) =>
  useQuery({ queryKey: key(slug, "summary", range), queryFn: () => getSummary(slug, range), ...options });
export const useSalesByDay = (slug: string, range: Range) =>
  useQuery({ queryKey: key(slug, "days", range), queryFn: () => getSalesByDay(slug, range), ...options });
export const usePayments = (slug: string, range: Range) =>
  useQuery({ queryKey: key(slug, "payments", range), queryFn: () => getPayments(slug, range), ...options });
export const useGst = (slug: string, range: Range) => useQuery({ queryKey: key(slug, "gst", range), queryFn: () => getGst(slug, range), ...options });
export const useTopItems = (slug: string, range: Range, by: TopBy) =>
  useQuery({ queryKey: key(slug, "top", range, by), queryFn: () => getTopItems(slug, range, by), ...options });
export const useDiscounts = (slug: string, range: Range) =>
  useQuery({ queryKey: key(slug, "discounts", range), queryFn: () => getDiscounts(slug, range), ...options });
export const useReturnReasons = (slug: string, range: Range) =>
  useQuery({ queryKey: key(slug, "returns", range), queryFn: () => getReturnReasons(slug, range), ...options });
