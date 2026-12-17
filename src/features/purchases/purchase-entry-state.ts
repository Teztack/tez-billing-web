import type { PurchaseInput, SupplierPaymentMode } from "@/api/admin/purchases.api";
import type { LookupItem } from "@/api/retail.types";
import { axesText, parseRupees } from "@/lib/retail";

/*
  The purchase entry form's state, as plain functions (unit-tested): the lines typed in, a preview of the
  totals, what is wrong, and the request body. The API works out the final figures; the preview matches
  it whenever every line's GST rate is given (with "Auto" the store's tax rules decide on save).
*/

export const AUTO_RATE = "auto";
export const RATES = [
  { value: AUTO_RATE, label: "Auto" },
  { value: "0", label: "0%" },
  { value: "500", label: "5%" },
  { value: "1200", label: "12%" },
  { value: "1800", label: "18%" },
  { value: "2800", label: "28%" },
];

const BP = 10_000;
const RUPEE = 100;

export interface EntryLine {
  variantId: string;
  name: string;
  variant: string;
  sku: string;
  qty: string;
  /** ₹ per piece before GST, as typed. */
  cost: string;
  rate: string;
  /** New selling price (₹), optional. */
  price: string;
  currentPriceMinor: number;
}

export interface EntryHeader {
  supplierId: string;
  invoiceNumber: string;
  invoiceDate: string;
  otherCharges: string;
  paid: string;
  payMode: SupplierPaymentMode;
  payReference: string;
  notes: string;
}

/** A scanned item: one more of it when it is already on the list. */
export function addItem(lines: readonly EntryLine[], item: LookupItem): EntryLine[] {
  const existing = lines.find((l) => l.variantId === item.id);
  if (existing) return lines.map((l) => (l === existing ? { ...l, qty: String((Number(l.qty) || 0) + 1) } : l));
  return [
    ...lines,
    {
      variantId: item.id,
      name: item.styleName,
      variant: axesText(item.axes),
      sku: item.sku,
      qty: "1",
      cost: "",
      rate: AUTO_RATE,
      price: "",
      currentPriceMinor: item.priceMinor,
    },
  ];
}

const qtyOf = (l: EntryLine) => (/^\d+$/.test(l.qty.trim()) ? Number(l.qty) : 0);
const costOf = (l: EntryLine) => parseRupees(l.cost);

export interface Preview {
  taxableMinor: number;
  /** null while some line's rate is "Auto": the tax rules decide on save. */
  gstMinor: number | null;
  otherChargesMinor: number;
  /** Rounded to the rupee, like the API; null with the GST. */
  totalMinor: number | null;
  pieces: number;
}

export function preview(lines: readonly EntryLine[], otherCharges: string): Preview {
  const taxables = lines.map((l) => qtyOf(l) * (costOf(l) ?? 0));
  const taxableMinor = taxables.reduce((a, t) => a + t, 0);
  const isAuto = lines.some((l) => l.rate === AUTO_RATE);
  const gstMinor = isAuto ? null : lines.reduce((a, l, i) => a + Math.round(((taxables[i] ?? 0) * Number(l.rate)) / BP), 0);
  const otherChargesMinor = parseRupees(otherCharges) ?? 0;
  const raw = gstMinor === null ? null : taxableMinor + gstMinor + otherChargesMinor;
  return {
    taxableMinor,
    gstMinor,
    otherChargesMinor,
    totalMinor: raw === null ? null : Math.round(raw / RUPEE) * RUPEE,
    pieces: lines.reduce((a, l) => a + qtyOf(l), 0),
  };
}

/** What stops the entry from being saved, in the order the eye meets it (empty = ready). */
export function problemsOf(header: EntryHeader, lines: readonly EntryLine[]): string[] {
  const checks: Array<[boolean, string]> = [
    [!header.supplierId, "Choose the supplier."],
    [!header.invoiceNumber.trim(), "Type the supplier's invoice number."],
    [!header.invoiceDate, "Give the bill's date."],
    [lines.length === 0, "Add the items on the bill."],
  ];
  const money: Array<[boolean, string]> = [
    [isBadRupees(header.otherCharges), "Other charges must be an amount in rupees."],
    [isBadRupees(header.paid), "Paid now must be an amount in rupees."],
  ];
  return [...checks, ...lines.flatMap(lineProblems), ...money].filter(([isWrong]) => isWrong).map(([, message]) => message);
}

/** Filled in but not an amount (empty is fine: optional). */
const isBadRupees = (text: string) => text.trim() !== "" && parseRupees(text) === null;

function lineProblems(l: EntryLine): Array<[boolean, string]> {
  const label = `${l.name} ${l.variant}`.trim();
  return [
    [qtyOf(l) <= 0, `Quantity for ${label}.`],
    [costOf(l) === null, `Cost per piece for ${label}.`],
    [isBadRupees(l.price), `New selling price for ${label}.`],
  ];
}

export function toPurchaseInput(header: EntryHeader, lines: readonly EntryLine[]): PurchaseInput {
  const paidMinor = parseRupees(header.paid) ?? 0;
  const otherChargesMinor = parseRupees(header.otherCharges) ?? 0;
  return {
    supplierId: header.supplierId,
    supplierInvoiceNumber: header.invoiceNumber.trim(),
    supplierInvoiceDate: header.invoiceDate,
    lines: lines.map((l) => ({
      variantId: l.variantId,
      qty: qtyOf(l),
      unitCostMinor: costOf(l) ?? 0,
      ...(l.rate === AUTO_RATE ? {} : { rateBp: Number(l.rate) }),
      ...(l.price.trim() ? { priceMinor: parseRupees(l.price) ?? undefined } : {}),
    })),
    ...(otherChargesMinor > 0 ? { otherChargesMinor } : {}),
    ...(header.notes.trim() ? { notes: header.notes.trim() } : {}),
    ...(paidMinor > 0 ? { payment: { amountMinor: paidMinor, mode: header.payMode, reference: header.payReference.trim() || undefined } } : {}),
  };
}
