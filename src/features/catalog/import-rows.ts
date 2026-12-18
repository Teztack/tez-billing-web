import type { AttributeDefinition } from "@/api/retail.types";
import { parseRupees } from "@/lib/retail";

/*
  A spreadsheet (as CSV rows) turned into import rows. Columns are found by name, ignoring case and spaces:
  the fixed ones below, plus one per catalog attribute (its key or label: "Category", "Size", "Colour"…).
  Prices are in rupees. Rows whose prices or quantity are not numbers are reported with their spreadsheet
  row number and not sent; the rest keep their row numbers so the API's problems point at the right line.
*/

export interface ImportRow {
  code: string;
  name: string;
  hsnCode: string;
  attributes: Record<string, string>;
  axes: Record<string, string>;
  mrpMinor: number;
  priceMinor: number;
  costMinor?: number;
  barcode?: string;
  openingQty?: number;
}

export interface RowProblem {
  /** The spreadsheet's row number (the header is row 1). */
  row: number;
  message: string;
}

const FIXED: Record<string, string[]> = {
  code: ["code", "stylecode", "itemcode"],
  name: ["name", "itemname", "stylename", "description"],
  hsnCode: ["hsn", "hsncode"],
  mrp: ["mrp"],
  price: ["price", "sellingprice", "saleprice", "rate"],
  cost: ["cost", "costprice", "purchaseprice"],
  barcode: ["barcode", "ean"],
  qty: ["qty", "quantity", "openingqty", "openingstock", "stock"],
};
const REQUIRED = ["code", "name", "hsnCode", "mrp", "price"];
const HEADER_ROW = 1;
const ALIASES: Record<string, string> = { colour: "color" };

const squash = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Which column holds each fixed field and each attribute. */
export function mapColumns(header: readonly string[], defs: readonly AttributeDefinition[]) {
  const names = header.map(squash);
  const fixed = Object.fromEntries(Object.entries(FIXED).map(([field, aliases]) => [field, names.findIndex((n) => aliases.includes(n))]));
  const attributes = defs
    .map((d) => ({ def: d, index: names.findIndex((n) => n === squash(d.key) || n === squash(d.label) || ALIASES[n] === d.key) }))
    .filter((a) => a.index >= 0);
  const missing = REQUIRED.filter((f) => (fixed[f] ?? -1) < 0);
  return { fixed, attributes, missing };
}

type Columns = ReturnType<typeof mapColumns>;

const cellAt = (cells: readonly string[], index: number | undefined) => (index === undefined || index < 0 ? "" : (cells[index] ?? "").trim());

function amount(text: string, label: string, problems: string[]): number | undefined {
  if (!text) return undefined;
  const paise = parseRupees(text);
  if (paise === null) problems.push(`${label} “${text}” is not an amount`);
  return paise ?? undefined;
}

function quantity(text: string, problems: string[]): number | undefined {
  if (!text) return undefined;
  if (!/^\d+$/.test(text)) problems.push(`Quantity “${text}” is not a whole number`);
  return /^\d+$/.test(text) ? Number(text) : undefined;
}

function toRow(cells: readonly string[], cols: Columns, problems: string[]): ImportRow {
  const get = (field: string) => cellAt(cells, cols.fixed[field]);
  const attributes: Record<string, string> = {};
  const axes: Record<string, string> = {};
  for (const { def, index } of cols.attributes) {
    const value = cellAt(cells, index);
    if (value) (def.isAxis ? axes : attributes)[def.key] = value;
  }
  // Read in column order, so problems are listed the way the row reads
  const mrp = amount(get("mrp"), "MRP", problems);
  const price = amount(get("price"), "Price", problems);
  const cost = amount(get("cost"), "Cost", problems);
  const barcode = get("barcode");
  const openingQty = quantity(get("qty"), problems);
  return {
    code: get("code"),
    name: get("name"),
    hsnCode: get("hsnCode"),
    attributes,
    axes,
    mrpMinor: mrp ?? 0,
    priceMinor: price ?? 0,
    ...(cost === undefined ? {} : { costMinor: cost }),
    ...(barcode ? { barcode } : {}),
    ...(openingQty === undefined ? {} : { openingQty }),
  };
}

export function rowsFromCsv(table: readonly string[][], defs: readonly AttributeDefinition[]) {
  const [header = [], ...body] = table;
  const cols = mapColumns(header, defs);
  if (cols.missing.length > 0) {
    return { rows: [] as ImportRow[], sourceRows: [] as number[], problems: [{ row: HEADER_ROW, message: `Missing columns: ${cols.missing.join(", ")}` }] };
  }
  const rows: ImportRow[] = [];
  const sourceRows: number[] = [];
  const problems: RowProblem[] = [];
  body.forEach((cells, i) => {
    const found: string[] = [];
    const row = toRow(cells, cols, found);
    const sheetRow = i + HEADER_ROW + 1;
    if (found.length > 0) problems.push(...found.map((message) => ({ row: sheetRow, message })));
    else {
      rows.push(row);
      sourceRows.push(sheetRow);
    }
  });
  return { rows, sourceRows, problems };
}

/** The template's header row: the fixed columns and the store's own attributes. */
export function templateHeader(defs: readonly AttributeDefinition[]): string[] {
  const attributes = [...defs].sort((a, b) => Number(a.isAxis) - Number(b.isAxis) || a.sortOrder - b.sortOrder).map((d) => d.label);
  return ["Code", "Name", "HSN", ...attributes, "MRP", "Price", "Cost", "Barcode", "Qty"];
}
