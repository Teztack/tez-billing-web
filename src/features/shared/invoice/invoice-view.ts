import type { EBill } from "@/api/public/e-bill.api";
import type { Bill, Payment, Quote, Totals } from "@/api/retail.types";

/*
  What an invoice shows, whatever it was built from: a saved bill (Bills screen,
  printing) or the live quote at the counter (the preview). One model, one
  document, so the preview is exactly what will print.
*/

export interface InvoiceLine {
  key: string;
  name: string;
  variant: string;
  hsnCode: string;
  qty: number;
  unitPriceMinor: number;
  rateBp: number;
  discountMinor: number;
  totalMinor: number;
  /** The offer behind this line's discount (ADR-0010), if any. */
  offerName: string | null;
}

export interface InvoiceBuyer {
  name: string;
  phone: string;
  gstin: string | null;
  address?: string | null;
}

export interface InvoiceView extends Totals {
  number: string | null;
  issuedAt: string | null;
  isDraft: boolean;
  isCancelled: boolean;
  placeOfSupply: string;
  buyer: InvoiceBuyer | null;
  lines: InvoiceLine[];
  payments: Array<Pick<Payment, "mode" | "amountMinor">>;
  notes: string;
  cancelReason: string | null;
  /** Who made the sale, when it was not the cashier. */
  salesperson: string | null;
  /** The bill offer (spend-and-save) and the coupon, if any. */
  billOfferName: string | null;
  couponCode: string | null;
}

const SEPARATOR = " · ";

/** "Cotton Kurta · M / Navy" → ["Cotton Kurta", "M / Navy"] */
function splitDescription(description: string): [string, string] {
  const [name = description, ...rest] = description.split(SEPARATOR);
  return [name, rest.join(SEPARATOR)];
}

const totalsOf = (t: Totals): Totals => ({
  grossMinor: t.grossMinor,
  discountMinor: t.discountMinor,
  taxableMinor: t.taxableMinor,
  cgstMinor: t.cgstMinor,
  sgstMinor: t.sgstMinor,
  igstMinor: t.igstMinor,
  roundOffMinor: t.roundOffMinor,
  totalMinor: t.totalMinor,
});

export function invoiceFromBill(bill: Bill): InvoiceView {
  return {
    ...totalsOf(bill),
    number: bill.invoiceNumber,
    issuedAt: bill.finalizedAt ?? bill.createdAt,
    isDraft: bill.status === "held",
    isCancelled: bill.status === "cancelled",
    placeOfSupply: bill.placeOfSupply,
    buyer: bill.customer ? { name: bill.customer.name, phone: bill.customer.phone, gstin: bill.customer.gstin, address: bill.customer.address } : null,
    lines: bill.lines.map((l) => {
      const [name, variant] = splitDescription(l.description);
      return {
        key: String(l.position),
        name,
        variant,
        hsnCode: l.hsnCode,
        qty: l.qty,
        unitPriceMinor: l.unitPriceMinor,
        rateBp: l.rateBp,
        discountMinor: l.lineDiscountMinor + l.billDiscountMinor,
        totalMinor: l.totalMinor,
        offerName: l.offerName,
      };
    }),
    payments: bill.payments,
    notes: bill.notes,
    cancelReason: bill.cancelReason,
    salesperson: bill.salespersonName,
    billOfferName: bill.offerName,
    couponCode: bill.couponCode,
  };
}

/** A bill opened from its e-bill link: the same document, with the customer's phone already masked by the API. */
export function invoiceFromEBill(bill: EBill["bill"]): InvoiceView {
  return {
    ...totalsOf(bill),
    number: bill.invoiceNumber,
    issuedAt: bill.finalizedAt ?? bill.createdAt,
    isDraft: false,
    isCancelled: bill.status === "cancelled",
    placeOfSupply: bill.placeOfSupply,
    buyer: bill.customer ? { name: bill.customer.name, phone: bill.customer.phone, gstin: bill.customer.gstin, address: bill.customer.address } : null,
    lines: bill.lines.map((l) => {
      const [name, variant] = splitDescription(l.description);
      return {
        key: String(l.position),
        name,
        variant,
        hsnCode: l.hsnCode,
        qty: l.qty,
        unitPriceMinor: l.unitPriceMinor,
        rateBp: l.rateBp,
        discountMinor: l.lineDiscountMinor + l.billDiscountMinor,
        totalMinor: l.totalMinor,
        offerName: null,
      };
    }),
    payments: bill.payments.map((p) => ({ mode: p.mode as Payment["mode"], amountMinor: p.amountMinor })),
    notes: bill.notes,
    cancelReason: bill.cancelReason,
    salesperson: bill.salespersonName,
    billOfferName: null,
    couponCode: null,
  };
}

export interface PreviewExtras {
  buyerName: string;
  buyerPhone: string;
  buyerGstin?: string;
  buyerAddress?: string;
  notes?: string;
  salesperson?: string | null;
  placeOfSupply: string;
  payments: Array<Pick<Payment, "mode" | "amountMinor">>;
}

/** The buyer as typed at the counter (none without a phone number). */
function previewBuyer(extras: PreviewExtras): InvoiceBuyer | null {
  const phone = extras.buyerPhone.trim();
  if (!phone) return null;
  return { name: extras.buyerName.trim(), phone, gstin: extras.buyerGstin?.trim() || null, address: extras.buyerAddress?.trim() || null };
}

/** The counter's live preview: not saved yet, so no number and no date. */
export function invoiceFromQuote(quote: Quote, extras: PreviewExtras): InvoiceView {
  return {
    ...totalsOf(quote),
    number: null,
    issuedAt: null,
    isDraft: true,
    isCancelled: false,
    placeOfSupply: extras.placeOfSupply,
    buyer: previewBuyer(extras),
    lines: quote.lines.map((l) => {
      const [name, variant] = splitDescription(l.description);
      return {
        key: l.variantId,
        name,
        variant,
        hsnCode: l.hsnCode,
        qty: l.qty,
        unitPriceMinor: l.unitPriceMinor,
        rateBp: l.rateBp,
        discountMinor: l.lineDiscountMinor + l.billDiscountMinor,
        totalMinor: l.totalMinor,
        offerName: l.offerName,
      };
    }),
    payments: extras.payments,
    notes: extras.notes?.trim() ?? "",
    cancelReason: null,
    salesperson: extras.salesperson ?? null,
    billOfferName: quote.billOffer?.offerName ?? null,
    couponCode: quote.couponCode,
  };
}
