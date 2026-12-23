"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addExpense, listExpenses, voidExpense, type ExpenseInput } from "@/api/account/expenses.api";
import { closeDay, getCashDay, listCloses, type CloseInput } from "@/api/admin/cashbook.api";

/* React Query hooks for expenses and the day close. An expense changes the day's expected cash, so both refetch. */

const EXPENSES = "expenses";
const CASHBOOK = "cashbook";

function useRefresh(slug: string) {
  const client = useQueryClient();
  return () => Promise.all([EXPENSES, CASHBOOK].map((key) => client.invalidateQueries({ queryKey: [key, slug] })));
}

export const useExpenses = (slug: string, filter: { from?: string; to?: string; includeVoided?: boolean; page?: number }) =>
  useQuery({ queryKey: [EXPENSES, slug, filter], queryFn: () => listExpenses(slug, filter), placeholderData: keepPreviousData });

export function useAddExpense(slug: string) {
  const refresh = useRefresh(slug);
  return useMutation({ mutationFn: (input: ExpenseInput) => addExpense(slug, input), onSuccess: refresh });
}

export function useVoidExpense(slug: string) {
  const refresh = useRefresh(slug);
  return useMutation({ mutationFn: (v: { id: string; reason: string }) => voidExpense(slug, v.id, v.reason), onSuccess: refresh });
}

export const useCashDay = (slug: string, date: string) => useQuery({ queryKey: [CASHBOOK, slug, "day", date], queryFn: () => getCashDay(slug, date) });

export const useCloses = (slug: string, page = 1) =>
  useQuery({ queryKey: [CASHBOOK, slug, "closes", page], queryFn: () => listCloses(slug, page), placeholderData: keepPreviousData });

export function useCloseDay(slug: string) {
  const refresh = useRefresh(slug);
  return useMutation({ mutationFn: (input: CloseInput) => closeDay(slug, input), onSuccess: refresh });
}
