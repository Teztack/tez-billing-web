/*
  Text read from a bill (OCR or a PDF's text) turned into a bill to review: the header (supplier GSTIN, invoice
  number, date, total) and the item lines (description, HSN, GST %, quantity, rate, amount). Free OCR reads
  text, not tables, so this guesses from patterns — every result is reviewed before it is saved. A line whose
  quantity × rate doesn't make its amount is flagged, so the eye goes there first. Pure: tested with real-looking
  OCR text.
*/

export interface ReadLine {
  description: string;
  hsnCode: string | null;
  /** Basis points (500 = 5%). */
  gstBp: number | null;
  qty: number | null;
  /** Rupees in paise. */
  rateMinor: number | null;
  amountMinor: number | null;
  /** quantity × rate makes the amount (within a rupee): the numbers were read as one line. */
  isConsistent: boolean;
}

export interface ReadBill {
  /** Every GSTIN on the bill (the supplier's is usually the first that isn't the store's). */
  gstins: string[];
  invoiceNumber: string | null;
  /** YYYY-MM-DD */
  date: string | null;
  totalMinor: number | null;
  lines: ReadLine[];
}

const GSTIN = /\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/g;
/** "Invoice No: TK/2026/0457" — after "No", "Number" or "#", a code with at least one digit. */
const INVOICE_NO = /\b(?:invoice|inv|bill)\s*(?:no|number|#)\.?\s*[:#-]?\s*([A-Z0-9/-]*\d[A-Z0-9/-]*)/i;
const NUMERIC_DATE = /\b(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})\b/;
const WORD_DATE = /\b(\d{1,2})[\s-]+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,-]+(\d{2,4})\b/i;
const TOTAL = /\b(grand\s*total|net\s*(?:amount|payable)|total\s*amount|invoice\s*total|total)\b/i;
const NOT_AN_ITEM =
  /\b(sub\s*total|total|cgst|sgst|igst|cess|round(?:ed)?\s*off|taxable|amount\s*in\s*words|rupees|balance|gstin|invoice|bill\s*no|phone|mobile|e-?mail|address|state\s*code|bank|ifsc|a\/c|thank|ph|tel|road|street|nagar|pin\s*code)\b/i;
const NUMBER = /(?<![\w.])\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?(?![\w])|(?<![\w.])\d+(?:\.\d{1,2})?(?![\w])/g;
const PERCENT = /(\d{1,2}(?:\.\d{1,2})?)\s?%/;
const HSN = /^(?:\d{4}|\d{6}|\d{8})$/;
const LETTERS = /[A-Za-z]{3,}/;
const SERIAL = /^\s*\d{1,3}[.)]?\s+/;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const PAISE = 100;
const BP_PER_PERCENT = 100;
const CENTURY = 2000;
const SHORT_YEAR = 100;
const MONTHS_IN_YEAR = 12;
const DAYS_IN_MONTH = 31;
const TOLERANCE_MINOR = 100;
const MAX_QTY = 100_000;
const DATE_PAD = 2;
const MONTH_LETTERS = 3;

/** "1,25,000.50" → 12500050 paise. */
export const toMinor = (text: string): number => Math.round(Number(text.replace(/,/g, "")) * PAISE);

function isoDate(day: number, month: number, year: number): string | null {
  const fullYear = year < SHORT_YEAR ? CENTURY + year : year;
  if (month < 1 || month > MONTHS_IN_YEAR || day < 1 || day > DAYS_IN_MONTH) return null;
  return `${fullYear}-${String(month).padStart(DATE_PAD, "0")}-${String(day).padStart(DATE_PAD, "0")}`;
}

/** The first date on the bill, day first (Indian bills): 05/12/2026, 5-12-26, 5 Dec 2026. */
export function findDate(text: string): string | null {
  const numeric = NUMERIC_DATE.exec(text);
  if (numeric) return isoDate(Number(numeric[1]), Number(numeric[2]), Number(numeric[3]));
  const word = WORD_DATE.exec(text);
  if (!word) return null;
  return isoDate(Number(word[1]), MONTHS.indexOf((word[2] ?? "").toLowerCase().slice(0, MONTH_LETTERS)) + 1, Number(word[3]));
}

const lastNumber = (line: string): number | null => {
  const all = [...line.matchAll(NUMBER)].map((m) => m[0]);
  const last = all.at(-1);
  return last ? toMinor(last) : null;
};

/** The last "total" on the bill (the grand total comes after subtotals). */
function findTotal(lines: readonly string[]): number | null {
  let total: number | null = null;
  for (const line of lines) {
    if (TOTAL.test(line) && !/\bsub\s*total\b/i.test(line)) total = lastNumber(line) ?? total;
  }
  return total;
}

/** quantity and rate among the numbers before the amount, such that quantity × rate ≈ amount. */
function qtyAndRate(numbers: readonly string[], amountMinor: number): { qty: number; rateMinor: number } | null {
  for (let i = 0; i < numbers.length; i++) {
    for (let j = 0; j < numbers.length; j++) {
      if (i === j) continue;
      const qty = Number((numbers[i] ?? "").replace(/,/g, ""));
      const rate = toMinor(numbers[j] ?? "0");
      if (Number.isInteger(qty) && qty > 0 && qty < MAX_QTY && Math.abs(qty * rate - amountMinor) <= TOLERANCE_MINOR) return { qty, rateMinor: rate };
    }
  }
  return null;
}

/** A best guess when nothing multiplies out: the first whole number is the quantity, the next the rate. */
function guess(numbers: readonly string[], amountMinor: number): { qty: number | null; rateMinor: number | null } {
  const qtyText = numbers.find((n) => /^\d+$/.test(n) && Number(n) < MAX_QTY);
  const qty = qtyText ? Number(qtyText) : null;
  const rateText = numbers.find((n) => n !== qtyText);
  const rateMinor = rateText ? toMinor(rateText) : qty ? Math.round(amountMinor / qty) : null;
  return { qty, rateMinor };
}

/** One item line, or null when the line isn't one (a header, a total, an address). */
export function readItemLine(raw: string): ReadLine | null {
  const line = raw
    .replace(/₹|Rs\.?/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!LETTERS.test(line) || NOT_AN_ITEM.test(line)) return null;
  const percent = PERCENT.exec(line);
  const withoutPercent = percent ? line.replace(percent[0], " ") : line;
  const tokens = [...withoutPercent.replace(SERIAL, "").matchAll(NUMBER)].map((m) => m[0]);
  const hsnCode = tokens.find((t) => HSN.test(t)) ?? null;
  const numbers = tokens.filter((t) => t !== hsnCode);
  const amountText = numbers.at(-1);
  if (!amountText || numbers.length < 2) return null;
  const amountMinor = toMinor(amountText);
  const before = numbers.slice(0, -1);
  const exact = qtyAndRate(before, amountMinor);
  const { qty, rateMinor } = exact ?? guess(before, amountMinor);
  const firstNumber = withoutPercent.replace(SERIAL, "").search(/\d/);
  const description = (firstNumber > 0 ? withoutPercent.replace(SERIAL, "").slice(0, firstNumber) : withoutPercent.replace(SERIAL, ""))
    .replace(/[|:]+$/g, "")
    .trim();
  return {
    description,
    hsnCode,
    gstBp: percent ? Math.round(Number(percent[1]) * BP_PER_PERCENT) : null,
    qty,
    rateMinor,
    amountMinor,
    isConsistent: exact !== null,
  };
}

export function readBill(lines: readonly string[]): ReadBill {
  const text = lines.join("\n");
  return {
    gstins: [...new Set(text.toUpperCase().match(GSTIN) ?? [])],
    invoiceNumber: INVOICE_NO.exec(text)?.[1]?.toUpperCase() ?? null,
    date: findDate(text),
    totalMinor: findTotal(lines),
    lines: lines.map(readItemLine).filter((l): l is ReadLine => l !== null),
  };
}

export interface ReadPrice {
  name: string;
  hsnCode: string | null;
  mrpMinor: number;
  priceMinor: number;
}

/** A price list: each item line's name, HSN, MRP (the highest price on the line) and selling price (the last). */
export function readPriceList(lines: readonly string[]): ReadPrice[] {
  return lines.flatMap((raw) => {
    const line = raw
      .replace(/₹|Rs\.?/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!LETTERS.test(line) || NOT_AN_ITEM.test(line)) return [];
    const body = line.replace(SERIAL, "");
    const tokens = [...body.matchAll(NUMBER)].map((m) => m[0]);
    const hsnCode = tokens.find((t) => HSN.test(t)) ?? null;
    const prices = tokens.filter((t) => t !== hsnCode).map(toMinor);
    const priceMinor = prices.at(-1);
    if (priceMinor === undefined || priceMinor <= 0) return [];
    const firstNumber = body.search(/\d/);
    const name = (firstNumber > 0 ? body.slice(0, firstNumber) : body).trim();
    return name ? [{ name, hsnCode, mrpMinor: Math.max(...prices), priceMinor }] : [];
  });
}
