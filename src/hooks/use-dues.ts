"use client";

import { useQuery } from "@tanstack/react-query";
import { getDuesSummary, listCustomerDues, listOpenCreditNotes, listSupplierDues } from "@/api/admin/dues.api";

/* React Query hooks for the Dues screen (refetched when payments, bills or purchases change). */

const DUES = "dues";

export const useDuesSummary = (slug: string) => useQuery({ queryKey: [DUES, slug, "summary"], queryFn: () => getDuesSummary(slug) });
export const useCustomerDues = (slug: string) => useQuery({ queryKey: [DUES, slug, "customers"], queryFn: () => listCustomerDues(slug) });
export const useSupplierDues = (slug: string) => useQuery({ queryKey: [DUES, slug, "suppliers"], queryFn: () => listSupplierDues(slug) });
export const useOpenCreditNotes = (slug: string) => useQuery({ queryKey: [DUES, slug, "credit-notes"], queryFn: () => listOpenCreditNotes(slug) });
