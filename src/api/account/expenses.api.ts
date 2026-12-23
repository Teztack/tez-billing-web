import { apiPath, request } from "@/lib/api-client";
import type { PageInfo } from "../types";

/* Account zone — staff record shop expenses; admin zone — owners / managers void them. */

export type ExpenseMode = "cash" | "upi" | "bank" | "card";

export interface Expense {
  id: string;
  spentOn: string;
  category: string;
  description: string;
  amountMinor: number;
  mode: ExpenseMode;
  reference: string;
  createdAt: string;
  isVoided: boolean;
  voidReason: string | null;
}

export interface ExpenseInput {
  spentOn?: string;
  category: string;
  description?: string;
  amountMinor: number;
  mode: ExpenseMode;
  reference?: string;
}

const PAGE_SIZE = 50;

export const listExpenses = (slug: string, filter: { from?: string; to?: string; includeVoided?: boolean; page?: number }) => {
  const params = new URLSearchParams({ page: String(filter.page ?? 1), pageSize: String(PAGE_SIZE) });
  if (filter.from) params.set("from", filter.from);
  if (filter.to) params.set("to", filter.to);
  if (filter.includeVoided) params.set("includeVoided", "true");
  return request<{ data: Expense[]; totalMinor: number; page: PageInfo }>(apiPath(slug, "account", `/expenses?${params.toString()}`));
};

export const addExpense = async (slug: string, input: ExpenseInput) =>
  (await request<{ data: Expense }>(apiPath(slug, "account", "/expenses"), { method: "POST", body: JSON.stringify(input) })).data;

export const voidExpense = async (slug: string, id: string, reason: string) =>
  (await request<{ data: Expense }>(apiPath(slug, "admin", `/expenses/${encodeURIComponent(id)}/void`), { method: "POST", body: JSON.stringify({ reason }) }))
    .data;
