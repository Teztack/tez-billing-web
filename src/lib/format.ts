/*
  File: lib/format.ts — how numbers, money and dates are written. Money arrives
  from the API as integer minor units + currency (never floats).
*/

const MINOR_DIGITS: Record<string, number> = { JPY: 0, KRW: 0, BHD: 3, KWD: 3 };
const DEFAULT_DIGITS = 2;

export function formatMoney(amountMinor: number, currency: string, locale = "en"): string {
  const digits = MINOR_DIGITS[currency.toUpperCase()] ?? DEFAULT_DIGITS;
  return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(
    amountMinor / 10 ** digits,
  );
}

/** Dates are UTC ISO strings from the API; shown in the viewer's (or tenant's) zone. */
export function formatDate(iso: string, locale = "en", timeZone?: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", ...(timeZone ? { timeZone } : {}) }).format(new Date(iso));
}
