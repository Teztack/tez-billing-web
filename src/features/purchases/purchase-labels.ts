import type { SupplierPaymentMode } from "@/api/admin/purchases.api";
import { formatInr } from "@/lib/retail";

/* Words and formats the supplier and purchase screens share. */

export const PAY_MODES: Array<{ value: SupplierPaymentMode; label: string }> = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank", label: "Bank" },
  { value: "cheque", label: "Cheque" },
];

export const payModeLabel = (mode: string): string => PAY_MODES.find((m) => m.value === mode)?.label ?? mode;

/** "2026-12-18" → "18 Dec 2026" (a calendar date: no timezone shift). */
export function dateText(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Today as YYYY-MM-DD in this browser's timezone (the date input's format). */
export function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** +₹1,000.00 / −₹250.00 */
export const signedInr = (paise: number): string => (paise >= 0 ? `+${formatInr(paise)}` : `−${formatInr(-paise)}`);

/** What the store owes a supplier, in words: "We owe ₹1,000.00", "Advance ₹200.00", "Settled". */
export function balanceText(balanceMinor: number): string {
  if (balanceMinor > 0) return `We owe ${formatInr(balanceMinor)}`;
  if (balanceMinor < 0) return `Advance ${formatInr(-balanceMinor)}`;
  return "Settled";
}
