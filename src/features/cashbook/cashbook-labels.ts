import type { ExpenseMode } from "@/api/account/expenses.api";

/* Words, dates and periods the expense and day-close screens share. */

export const CATEGORIES = [
  { value: "rent", label: "Rent" },
  { value: "salary", label: "Salary" },
  { value: "electricity", label: "Electricity" },
  { value: "tea_snacks", label: "Tea & snacks" },
  { value: "transport", label: "Transport" },
  { value: "repairs", label: "Repairs" },
  { value: "packaging", label: "Packaging" },
  { value: "other", label: "Other" },
];

export const MODES: Array<{ value: ExpenseMode; label: string }> = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank", label: "Bank" },
  { value: "card", label: "Card" },
];

const SALE_MODES: Record<string, string> = { cash: "Cash", upi: "UPI", card: "Card", wallet: "Wallet", credit: "On credit", credit_note: "Credit note" };

export const categoryLabel = (value: string): string => CATEGORIES.find((c) => c.value === value)?.label ?? value.replace(/_/g, " ");
export const modeLabel = (value: string): string => SALE_MODES[value] ?? MODES.find((m) => m.value === value)?.label ?? value;

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Today as YYYY-MM-DD in this browser's timezone. */
export const todayIso = (now: Date = new Date()): string => iso(now);

export type Period = "month" | "last-month" | "all";

/** Inclusive date range for a period, ending today for this month. */
export function periodRange(period: Period, now: Date = new Date()): { from?: string; to?: string } {
  if (period === "all") return {};
  if (period === "month") return { from: iso(new Date(now.getFullYear(), now.getMonth(), 1)), to: iso(now) };
  return { from: iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)), to: iso(new Date(now.getFullYear(), now.getMonth(), 0)) };
}

/** "18 Dec 2026" for a calendar date. */
export function dateText(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
