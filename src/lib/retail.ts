/*
  File: lib/retail.ts — Indian retail formatting. Money is integer paise from the
  API; people type rupees ("1,299.50"). Percentages travel as basis points.
*/

const PAISE_PER_RUPEE = 100;
const BP_PER_PERCENT = 100;
const MAX_DECIMALS = 2;

const inrFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: MAX_DECIMALS,
  maximumFractionDigits: MAX_DECIMALS,
});

/** 129900 → "₹1,299.00" (Indian digit grouping: ₹1,29,900.00 for lakhs). */
export const formatInr = (paise: number): string => inrFormat.format(paise / PAISE_PER_RUPEE);

/** "1,299.5" → 129950; empty or invalid → null. Never uses floats for the stored value. */
export function parseRupees(text: string): number | null {
  const cleaned = text.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole = "0", fraction = ""] = cleaned.split(".");
  return Number(whole) * PAISE_PER_RUPEE + Number(fraction.padEnd(MAX_DECIMALS, "0"));
}

/** "12.5" → 1250 basis points; invalid or over 100% → null. */
export function parsePercent(text: string): number | null {
  const cleaned = text.replace(/[%\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const bp = Math.round(Number(cleaned) * BP_PER_PERCENT);
  return bp <= BP_PER_PERCENT * BP_PER_PERCENT ? bp : null;
}

/** 1250 → "12.5" (for an input box) */
export const percentText = (bp: number): string => String(bp / BP_PER_PERCENT);

/** 1250 → "12.5%" */
export const formatPercent = (bp: number): string => `${percentText(bp)}%`;

/** 129950 → "1299.50" (for an input box) */
export const rupeesText = (paise: number): string => (paise / PAISE_PER_RUPEE).toFixed(MAX_DECIMALS);

/** 500 (basis points of GST) → "5%" */
export const formatRate = formatPercent;

export type Role = "owner" | "admin" | "member";

/** The store's words for the account roles. */
export const ROLE_LABEL: Record<Role, string> = { owner: "Owner", admin: "Manager", member: "Cashier" };

export const canManage = (role: Role | undefined): boolean => role === "owner" || role === "admin";

/** "M / Navy / Slim" */
export const axesText = (axes: Record<string, string | number | boolean>): string => Object.values(axes).map(String).join(" / ");
