"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelPurchase,
  createPurchase,
  createSupplier,
  deleteSupplier,
  getPurchase,
  getSupplierLedger,
  listDebitNotes,
  listPurchases,
  listSuppliers,
  paySupplier,
  returnToSupplier,
  updateSupplier,
  voidSupplierPayment,
  type PurchaseInput,
  type SupplierInput,
  type SupplierPaymentMode,
} from "@/api/admin/purchases.api";

/* React Query hooks for suppliers, purchases, supplier payments and returns. */

const SUPPLIERS = "suppliers";
const PURCHASES = "purchases";
// Stock and costs change with every purchase: catalog and stock screens refetch too
const AFFECTED = [SUPPLIERS, PURCHASES, "debit-notes", "styles", "stock", "dues", "cashbook"];

function useRefreshAll(slug: string) {
  const client = useQueryClient();
  return () => Promise.all(AFFECTED.map((key) => client.invalidateQueries({ queryKey: [key, slug] })));
}

export const useSuppliers = (slug: string, filter: { q?: string; hasDue?: boolean; page?: number; pageSize?: number }) =>
  useQuery({ queryKey: [SUPPLIERS, slug, filter], queryFn: () => listSuppliers(slug, filter), placeholderData: keepPreviousData });

export const useSupplierLedger = (slug: string, id: string) => useQuery({ queryKey: [SUPPLIERS, slug, "one", id], queryFn: () => getSupplierLedger(slug, id) });

export function useCreateSupplier(slug: string) {
  const refresh = useRefreshAll(slug);
  return useMutation({ mutationFn: (input: SupplierInput) => createSupplier(slug, input), onSuccess: refresh });
}

export function useUpdateSupplier(slug: string, id: string) {
  const refresh = useRefreshAll(slug);
  return useMutation({ mutationFn: (patch: Partial<SupplierInput> & { isArchived?: boolean }) => updateSupplier(slug, id, patch), onSuccess: refresh });
}

export function usePaySupplier(slug: string, id: string) {
  const refresh = useRefreshAll(slug);
  return useMutation({
    mutationFn: (v: {
      amountMinor: number;
      mode: SupplierPaymentMode;
      reference?: string;
      settle?: Array<{ purchaseId: string; amountMinor: number }>;
      idempotencyKey: string;
    }) => paySupplier(slug, id, { amountMinor: v.amountMinor, mode: v.mode, reference: v.reference, settle: v.settle }, v.idempotencyKey),
    onSuccess: refresh,
  });
}

export const usePurchases = (
  slug: string,
  filter: { q?: string; status?: string; supplierId?: string; isOpen?: boolean; isOverdue?: boolean; page?: number },
) => useQuery({ queryKey: [PURCHASES, slug, filter], queryFn: () => listPurchases(slug, filter), placeholderData: keepPreviousData });

export const usePurchase = (slug: string, id: string) => useQuery({ queryKey: [PURCHASES, slug, "one", id], queryFn: () => getPurchase(slug, id) });

export const useDebitNotes = (slug: string, purchaseId: string) =>
  useQuery({ queryKey: ["debit-notes", slug, purchaseId], queryFn: () => listDebitNotes(slug, { purchaseId }) });

export function useCreatePurchase(slug: string) {
  const refresh = useRefreshAll(slug);
  return useMutation({
    mutationFn: (v: { input: PurchaseInput; idempotencyKey: string }) => createPurchase(slug, v.input, v.idempotencyKey),
    onSuccess: refresh,
  });
}

export function useCancelPurchase(slug: string, id: string) {
  const refresh = useRefreshAll(slug);
  return useMutation({ mutationFn: (reason: string) => cancelPurchase(slug, id, reason), onSuccess: refresh });
}

export function useReturnToSupplier(slug: string, id: string) {
  const refresh = useRefreshAll(slug);
  return useMutation({
    mutationFn: (v: { lines: Array<{ position: number; qty: number }>; reason: string; idempotencyKey: string }) =>
      returnToSupplier(slug, id, { lines: v.lines, reason: v.reason }, v.idempotencyKey),
    onSuccess: refresh,
  });
}

export function useDeleteSupplier(slug: string, id: string) {
  const refresh = useRefreshAll(slug);
  return useMutation({ mutationFn: () => deleteSupplier(slug, id), onSuccess: refresh });
}

export function useVoidSupplierPayment(slug: string, supplierId: string) {
  const refresh = useRefreshAll(slug);
  return useMutation({
    mutationFn: (v: { paymentId: string; reason: string }) => voidSupplierPayment(slug, supplierId, v.paymentId, v.reason),
    onSuccess: refresh,
  });
}
