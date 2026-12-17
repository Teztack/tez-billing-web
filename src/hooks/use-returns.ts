"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createReturn, getCreditNote, getReturnable, listCreditNotes, quoteReturn, type ReturnInput } from "@/api/account/returns.api";

/* React Query hooks for returns and exchanges. */

const KEY = "returns";

export const useReturnable = (slug: string, billId: string | null) =>
  useQuery({ queryKey: [KEY, slug, "bill", billId], queryFn: () => getReturnable(slug, billId ?? ""), enabled: Boolean(billId) });

export const useReturnQuote = (slug: string, billId: string | null, lines: ReturnInput["lines"]) =>
  useQuery({
    queryKey: [KEY, slug, "quote", billId, lines],
    queryFn: () => quoteReturn(slug, { billId: billId ?? "", lines }),
    enabled: Boolean(billId) && lines.length > 0,
    placeholderData: keepPreviousData,
  });

export function useCreateReturn(slug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { input: ReturnInput; idempotencyKey: string }) => createReturn(slug, v.input, v.idempotencyKey),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY, slug] }),
  });
}

export const useCreditNotes = (slug: string) => useQuery({ queryKey: [KEY, slug, "list"], queryFn: () => listCreditNotes(slug) });

export const useCreditNote = (slug: string, id: string) => useQuery({ queryKey: [KEY, slug, "one", id], queryFn: () => getCreditNote(slug, id) });
