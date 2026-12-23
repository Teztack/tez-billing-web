import { apiPath, request } from "@/lib/api-client";
import type { Paged } from "../types";

/* Admin zone — owners / managers: a day's cash and closing it. */

export interface DayClose {
  id: string;
  date: string;
  openingCashMinor: number;
  cashSalesMinor: number;
  cashCollectedMinor: number;
  cashRefundsMinor: number;
  cashExpensesMinor: number;
  cashToSuppliersMinor: number;
  expectedCashMinor: number;
  countedCashMinor: number;
  /** counted − expected: below zero is short, above is over. */
  differenceMinor: number;
  depositedMinor: number;
  closingCashMinor: number;
  note: string;
  createdAt: string;
}

export interface CashDay {
  date: string;
  /** null before the store's first close: the opening cash is typed then. */
  openingCashMinor: number | null;
  cashSalesMinor: number;
  cashCollectedMinor: number;
  cashRefundsMinor: number;
  cashExpensesMinor: number;
  cashToSuppliersMinor: number;
  expectedCashMinor: number;
  salesByMode: Array<{ mode: string; amountMinor: number }>;
  close: DayClose | null;
  /** Closed days: bills dated that day that reached the server after the close (phones billing offline). */
  lateBills: { count: number; totalMinor: number; cashMinor: number } | null;
}

export interface CloseInput {
  date: string;
  countedCashMinor: number;
  depositedMinor?: number;
  openingCashMinor?: number;
  note?: string;
}

export const getCashDay = async (slug: string, date?: string) =>
  (await request<{ data: CashDay }>(apiPath(slug, "admin", `/cashbook/day${date ? `?date=${date}` : ""}`))).data;

export const closeDay = async (slug: string, input: CloseInput) =>
  (await request<{ data: DayClose }>(apiPath(slug, "admin", "/cashbook/close"), { method: "POST", body: JSON.stringify(input) })).data;

export const listCloses = (slug: string, page = 1) => request<Paged<DayClose>>(apiPath(slug, "admin", `/cashbook/closes?page=${page}&pageSize=20`));
