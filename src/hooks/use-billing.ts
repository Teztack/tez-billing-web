"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMe } from "@/api/account/me.api";
import { discardHeldBill, getBill, getStoreSettings, listBills, quoteCart, saveBill, setApprovalPin } from "@/api/account/billing.api";
import type { BillInput, CartLine, Discount } from "@/api/retail.types";

/* React Query hooks for the counter: who I am, store settings, live quotes, bills. */

const BILLS = "bills";

export const useMe = (slug: string) => useQuery({ queryKey: ["me", slug], queryFn: () => getMe(slug) });

export const useStoreSettings = (slug: string) => useQuery({ queryKey: ["store-settings", slug], queryFn: () => getStoreSettings(slug) });

/** Re-prices the cart whenever it changes; keeps the last totals on screen while the next ones load. */
export const useQuote = (slug: string, cart: { lines: CartLine[]; billDiscount?: Discount; placeOfSupply?: string }) =>
  useQuery({
    queryKey: ["quote", slug, cart],
    queryFn: () => quoteCart(slug, cart),
    enabled: cart.lines.length > 0,
    placeholderData: keepPreviousData,
  });

export function useSaveBill(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { input: BillInput; idempotencyKey: string }) => saveBill(slug, v.input, v.idempotencyKey),
    onSuccess: () => client.invalidateQueries({ queryKey: [BILLS, slug] }),
  });
}

export const useBills = (slug: string, filter: { status?: string; page?: number }) =>
  useQuery({ queryKey: [BILLS, slug, filter], queryFn: () => listBills(slug, filter), placeholderData: keepPreviousData });

export const useBill = (slug: string, id: string) => useQuery({ queryKey: [BILLS, slug, "one", id], queryFn: () => getBill(slug, id) });

export function useDiscardHeld(slug: string) {
  const client = useQueryClient();
  return useMutation({ mutationFn: (id: string) => discardHeldBill(slug, id), onSuccess: () => client.invalidateQueries({ queryKey: [BILLS, slug] }) });
}

export const useSetPin = (slug: string) => useMutation({ mutationFn: (pin: string) => setApprovalPin(slug, pin) });
