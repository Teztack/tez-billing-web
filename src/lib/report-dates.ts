/*
  File: lib/report-dates.ts — report periods as store calendar dates
  (YYYY-MM-DD, inclusive). "Today" is today where the store is, not where the
  browser or server happens to be.
*/

export type Preset = "today" | "last7" | "thisMonth" | "lastMonth" | "thisFy";

export interface Range {
  from: string;
  to: string;
  /** Count bills brought in from before Tezretail too (reports leave them out by default). */
  includeImported?: boolean;
}

const DAY_MS = 86_400_000;
const WEEK_DAYS = 7;
const APRIL = 4;
const MONTH_PAD = 2;

export const PRESETS: Array<{ value: Preset; label: string }> = [
  { value: "today", label: "Today" },
  { value: "last7", label: "Last 7 days" },
  { value: "thisMonth", label: "This month" },
  { value: "lastMonth", label: "Last month" },
  { value: "thisFy", label: "This financial year" },
];

/** Today's date in a timezone, as YYYY-MM-DD. */
export const todayIn = (timeZone: string, now = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

const addDays = (date: string, days: number): string => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

const ymd = (year: number, month: number, day: number) => `${year}-${String(month).padStart(MONTH_PAD, "0")}-${String(day).padStart(MONTH_PAD, "0")}`;

export function rangeFor(preset: Preset, today: string): Range {
  const [year = 0, month = 1] = today.split("-").map(Number);
  if (preset === "today") return { from: today, to: today };
  if (preset === "last7") return { from: addDays(today, 1 - WEEK_DAYS), to: today };
  if (preset === "thisMonth") return { from: ymd(year, month, 1), to: today };
  if (preset === "lastMonth") {
    const firstOfThis = ymd(year, month, 1);
    const lastOfPrevious = addDays(firstOfThis, -1);
    const [prevYear = 0, prevMonth = 1] = lastOfPrevious.split("-").map(Number);
    return { from: ymd(prevYear, prevMonth, 1), to: lastOfPrevious };
  }
  const fyStart = month >= APRIL ? year : year - 1;
  return { from: ymd(fyStart, APRIL, 1), to: today };
}

/** "1 Dec – 17 Dec 2026", or one date. */
export function rangeLabel(range: Range): string {
  const fmt = (d: string, withYear: boolean) =>
    new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}), timeZone: "UTC" });
  return range.from === range.to ? fmt(range.from, true) : `${fmt(range.from, false)} – ${fmt(range.to, true)}`;
}
