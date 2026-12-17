/*
  File: lib/csv.ts — CSV text for downloads (Excel-friendly): fields with a
  comma, quote or line break are quoted; a leading = + - @ is neutralised so a
  spreadsheet never runs a cell as a formula.
*/

const NEEDS_QUOTES = /[",\r\n]/;
const FORMULA_START = /^[=+\-@]/;

function cell(value: string | number): string {
  const text = String(value);
  const safe = typeof value === "string" && FORMULA_START.test(text) ? `'${text}` : text;
  return NEEDS_QUOTES.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export const toCsv = (header: readonly string[], rows: ReadonlyArray<ReadonlyArray<string | number>>): string =>
  [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");

/** Paise as a plain rupee amount for spreadsheets: 129950 → "1299.50". */
export const csvRupees = (paise: number): string => (paise / PAISE_PER_RUPEE).toFixed(DECIMALS);

const PAISE_PER_RUPEE = 100;
const DECIMALS = 2;
