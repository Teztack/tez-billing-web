import type { PurchaseInput, Supplier } from "@/api/admin/purchases.api";
import type { LookupItem } from "@/api/retail.types";
import { parseRupees } from "@/lib/retail";
import type { ReadBill, ReadPrice } from "./bill-text";

/*
  What the owner reviews after a bill is read: a draft purchase (supplier, invoice, lines matched to catalog
  items) or draft catalog rows from a price list. Every field stays editable text until it is checked and turned
  into what the API takes. Pure: tested without a browser.
*/

/** A catalog import row, as POST /admin/catalog/import takes it (the same shape the spreadsheet import sends). */
export interface ImportRow {
  code: string;
  name: string;
  hsnCode: string;
  attributes: Record<string, string>;
  axes: Record<string, string>;
  mrpMinor: number;
  priceMinor: number;
}

// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- the GST slabs, in basis points (0%, 5%, 12%, 18%, 28%)
export const GST_RATES = [0, 500, 1200, 1800, 2800];
const DEFAULT_GST_BP = 500;
const PAISE = 100;

export interface DraftLine {
  key: string;
  description: string;
  hsnCode: string;
  qty: string;
  /** Rupees, as typed. */
  rate: string;
  gstBp: number;
  item: LookupItem | null;
  /** The numbers multiplied out when read: lines that didn't are shown first to check. */
  isConsistent: boolean;
}

export interface PurchaseDraft {
  supplierId: string;
  invoiceNumber: string;
  date: string;
  lines: DraftLine[];
  /** The bill's own total, to compare with the lines. */
  readTotalMinor: number | null;
}

const rupeeText = (minor: number | null) => (minor === null ? "" : String(minor / PAISE));

/** The supplier whose GSTIN is on the bill (the store's own GSTIN is skipped). */
export function supplierFor(gstins: readonly string[], suppliers: readonly Supplier[], storeGstin: string | null): Supplier | null {
  const theirs = gstins.filter((g) => g !== storeGstin);
  return suppliers.find((s) => s.gstin !== null && theirs.includes(s.gstin)) ?? null;
}

export function purchaseDraft(read: ReadBill, opts: { suppliers: readonly Supplier[]; storeGstin: string | null; today: string }): PurchaseDraft {
  return {
    supplierId: supplierFor(read.gstins, opts.suppliers, opts.storeGstin)?.id ?? "",
    invoiceNumber: read.invoiceNumber ?? "",
    date: read.date ?? opts.today,
    readTotalMinor: read.totalMinor,
    lines: read.lines.map((l, i) => ({
      key: `line-${i}`,
      description: l.description,
      hsnCode: l.hsnCode ?? "",
      qty: l.qty === null ? "" : String(l.qty),
      rate: rupeeText(l.rateMinor),
      gstBp: l.gstBp !== null && GST_RATES.includes(l.gstBp) ? l.gstBp : DEFAULT_GST_BP,
      item: null,
      isConsistent: l.isConsistent,
    })),
  };
}

/** The lines' value before GST, in paise (lines that don't parse count as 0). */
export const draftValueMinor = (draft: PurchaseDraft): number =>
  draft.lines.reduce((a, l) => a + (Number.parseInt(l.qty, 10) || 0) * (parseRupees(l.rate) ?? 0), 0);

type Result<T> = { value: T } | { error: string };

function lineProblem(l: DraftLine, n: number): string | null {
  if (!l.item) return `Line ${n} (${l.description || "no name"}): choose the item it is`;
  if (!/^\d+$/.test(l.qty.trim()) || Number(l.qty) < 1) return `Line ${n}: the quantity must be a whole number`;
  if (parseRupees(l.rate) === null) return `Line ${n}: the rate must be an amount in rupees`;
  return null;
}

export function toPurchaseInput(draft: PurchaseDraft): Result<PurchaseInput> {
  if (!draft.supplierId) return { error: "Choose the supplier" };
  if (!draft.invoiceNumber.trim()) return { error: "Enter the supplier's invoice number" };
  if (draft.lines.length === 0) return { error: "There are no lines to save" };
  const problem = draft.lines.map((l, i) => lineProblem(l, i + 1)).find((p) => p !== null);
  if (problem) return { error: problem };
  return {
    value: {
      supplierId: draft.supplierId,
      supplierInvoiceNumber: draft.invoiceNumber.trim(),
      supplierInvoiceDate: draft.date,
      lines: draft.lines.map((l) => ({ variantId: (l.item as LookupItem).id, qty: Number(l.qty), unitCostMinor: parseRupees(l.rate) ?? 0, rateBp: l.gstBp })),
    },
  };
}

export interface DraftPrice {
  key: string;
  code: string;
  name: string;
  hsnCode: string;
  mrp: string;
  price: string;
}

const CODE_DIGITS = 3;
const MAX_INITIALS = 3;

/** "Silk Saree Red", 4 → "SSR-004": a short code to change if the store has its own. */
export function suggestCode(name: string, n: number): string {
  const initials = name
    .split(/\s+/)
    .map((w) =>
      w
        .replace(/[^A-Za-z0-9]/g, "")
        .charAt(0)
        .toUpperCase(),
    )
    .filter(Boolean)
    .slice(0, MAX_INITIALS)
    .join("");
  return `${initials || "ITEM"}-${String(n).padStart(CODE_DIGITS, "0")}`;
}

export const priceDraft = (rows: readonly ReadPrice[]): DraftPrice[] =>
  rows.map((r, i) => ({
    key: `price-${i}`,
    code: suggestCode(r.name, i + 1),
    name: r.name,
    hsnCode: r.hsnCode ?? "",
    mrp: rupeeText(r.mrpMinor),
    price: rupeeText(r.priceMinor),
  }));

function priceRow(r: DraftPrice, n: number): Result<ImportRow> {
  const mrpMinor = parseRupees(r.mrp);
  const priceMinor = parseRupees(r.price);
  if (!r.name.trim() || !r.code.trim()) return { error: `Row ${n}: needs a name and a code` };
  if (!/^\d{4,8}$/.test(r.hsnCode.trim())) return { error: `Row ${n} (${r.name}): the HSN code is 4 to 8 digits` };
  if (mrpMinor === null || priceMinor === null) return { error: `Row ${n} (${r.name}): MRP and price must be amounts in rupees` };
  return { value: { code: r.code.trim().toUpperCase(), name: r.name.trim(), hsnCode: r.hsnCode.trim(), attributes: {}, axes: {}, mrpMinor, priceMinor } };
}

export function toImportRows(rows: readonly DraftPrice[]): Result<ImportRow[]> {
  if (rows.length === 0) return { error: "There are no items to import" };
  const out: ImportRow[] = [];
  for (const [i, r] of rows.entries()) {
    const row = priceRow(r, i + 1);
    if ("error" in row) return row;
    out.push(row.value);
  }
  return { value: out };
}
