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

/** Saves rows as a .csv file in the browser (Excel opens it). */
export function downloadCsv(filename: string, header: readonly string[], rows: ReadonlyArray<ReadonlyArray<string | number>>): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([toCsv(header, rows)], { type: "text/csv;charset=utf-8" }));
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

/** Excel's UTF-8 byte-order mark, which can start a saved CSV file. */
const BYTE_ORDER_MARK = 0xfeff;

class CsvReader {
  rows: string[][] = [];
  private row: string[] = [];
  private field = "";
  private isQuoted = false;

  /** Feeds one character (`next` is the one after it); returns how many extra characters were used. */
  read(ch: string, next: string | undefined): number {
    if (this.isQuoted) return this.readQuoted(ch, next);
    if (ch === '"') this.isQuoted = true;
    else if (ch === ",") this.endField();
    else if (ch === "\n") this.endRow();
    else if (ch !== "\r") this.field += ch;
    return 0;
  }

  private readQuoted(ch: string, next: string | undefined): number {
    if (ch === '"' && next === '"') {
      this.field += '"';
      return 1;
    }
    if (ch === '"') this.isQuoted = false;
    else this.field += ch;
    return 0;
  }

  private endField(): void {
    this.row.push(this.field);
    this.field = "";
  }

  endRow(): void {
    this.endField();
    if (this.row.some((c) => c.trim() !== "")) this.rows.push(this.row);
    this.row = [];
  }

  hasPending(): boolean {
    return this.field !== "" || this.row.length > 0;
  }
}

/** Rows of a CSV file as Excel saves it: quoted fields may hold commas, line breaks and doubled quotes; blank lines are skipped. */
export function parseCsv(text: string): string[][] {
  const input = text.charCodeAt(0) === BYTE_ORDER_MARK ? text.slice(1) : text;
  const reader = new CsvReader();
  for (let i = 0; i < input.length; i++) i += reader.read(input.charAt(i), input[i + 1]);
  if (reader.hasPending()) reader.endRow();
  return reader.rows;
}
