"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getCustomerLedger, listCustomers, listStaff, receiveCreditPayment } from "@/api/account/billing.api";
import { createCustomer, deleteCustomer, updateCustomer, voidCustomerPayment, type CustomerFields } from "@/api/admin/customers-admin.api";
import type { CreditPaymentMode } from "@/api/retail.types";

/* React Query hooks for customers, their credit ledger, and the store's staff. Changes refetch dues too. */

const CUSTOMERS = "customers";
const STAFF_STALE_MS = 300_000;

function useRefresh(slug: string) {
  const client = useQueryClient();
  return () => Promise.all([CUSTOMERS, "dues", "cashbook"].map((key) => client.invalidateQueries({ queryKey: [key, slug] })));
}

export const useStaff = (slug: string) => useQuery({ queryKey: ["staff", slug], queryFn: () => listStaff(slug), staleTime: STAFF_STALE_MS });

export const useCustomers = (slug: string, filter: { q?: string; hasDue?: boolean; includeArchived?: boolean; page?: number }) =>
  useQuery({ queryKey: [CUSTOMERS, slug, filter], queryFn: () => listCustomers(slug, filter), placeholderData: keepPreviousData });

export const useCustomerLedger = (slug: string, id: string) => useQuery({ queryKey: [CUSTOMERS, slug, "one", id], queryFn: () => getCustomerLedger(slug, id) });

export function useReceivePayment(slug: string, id: string) {
  const refresh = useRefresh(slug);
  return useMutation({
    mutationFn: (v: { amountMinor: number; mode: CreditPaymentMode; reference?: string; isAdvance?: boolean; idempotencyKey: string }) =>
      receiveCreditPayment(slug, id, { amountMinor: v.amountMinor, mode: v.mode, reference: v.reference, isAdvance: v.isAdvance }, v.idempotencyKey),
    onSuccess: refresh,
  });
}

export function useCreateCustomer(slug: string) {
  const refresh = useRefresh(slug);
  return useMutation({ mutationFn: (input: CustomerFields & { phone: string }) => createCustomer(slug, input), onSuccess: refresh });
}

export function useUpdateCustomer(slug: string, id: string) {
  const refresh = useRefresh(slug);
  return useMutation({ mutationFn: (patch: CustomerFields & { isArchived?: boolean }) => updateCustomer(slug, id, patch), onSuccess: refresh });
}

export function useDeleteCustomer(slug: string, id: string) {
  const refresh = useRefresh(slug);
  return useMutation({ mutationFn: () => deleteCustomer(slug, id), onSuccess: refresh });
}

export function useVoidCustomerPayment(slug: string, customerId: string) {
  const refresh = useRefresh(slug);
  return useMutation({
    mutationFn: (v: { paymentId: string; reason: string }) => voidCustomerPayment(slug, customerId, v.paymentId, v.reason),
    onSuccess: refresh,
  });
}
