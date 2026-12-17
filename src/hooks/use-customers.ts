"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getCustomerLedger, listCustomers, listStaff, receiveCreditPayment } from "@/api/account/billing.api";
import type { CreditPaymentMode } from "@/api/retail.types";

/* React Query hooks for customers, their credit ledger, and the store's staff. */

const CUSTOMERS = "customers";
const STAFF_STALE_MS = 300_000;

export const useStaff = (slug: string) => useQuery({ queryKey: ["staff", slug], queryFn: () => listStaff(slug), staleTime: STAFF_STALE_MS });

export const useCustomers = (slug: string, filter: { q?: string; hasDue?: boolean; page?: number }) =>
  useQuery({ queryKey: [CUSTOMERS, slug, filter], queryFn: () => listCustomers(slug, filter), placeholderData: keepPreviousData });

export const useCustomerLedger = (slug: string, id: string) => useQuery({ queryKey: [CUSTOMERS, slug, "one", id], queryFn: () => getCustomerLedger(slug, id) });

export function useReceivePayment(slug: string, id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { amountMinor: number; mode: CreditPaymentMode; reference?: string; idempotencyKey: string }) =>
      receiveCreditPayment(slug, id, { amountMinor: v.amountMinor, mode: v.mode, reference: v.reference }, v.idempotencyKey),
    onSuccess: () => client.invalidateQueries({ queryKey: [CUSTOMERS, slug] }),
  });
}
