import { apiPath, request } from "@/lib/api-client";

/* Admin zone — reports for owners and managers. Periods are store dates (YYYY-MM-DD, inclusive). Money in paise. */

export interface Range {
  from: string;
  to: string;
  /** Count bills brought in from before Tezretail too (reports leave them out by default). */
  includeImported?: boolean;
}

export interface Summary {
  bills: number;
  piecesSold: number;
  grossMinor: number;
  discountMinor: number;
  taxableMinor: number;
  taxMinor: number;
  totalMinor: number;
  creditGivenMinor: number;
  averageBillMinor: number;
  returns: number;
  returnsMinor: number;
  netSalesMinor: number;
  costMinor: number;
  marginMinor: number;
}

export interface DaySales {
  date: string;
  bills: number;
  totalMinor: number;
  returnsMinor: number;
}

export interface PaymentRow {
  mode: string;
  payments: number;
  amountMinor: number;
}

export interface GstRow {
  hsnCode: string;
  rateBp: number;
  qty: number;
  taxableMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  totalMinor: number;
  returnedTaxableMinor: number;
}

export type TopBy = "style" | "category" | "size" | "color";

export interface TopRow {
  label: string;
  qty: number;
  totalMinor: number;
  marginMinor: number;
}

export interface DiscountRow {
  userId: string;
  name: string;
  bills: number;
  discountedBills: number;
  discountMinor: number;
  approvals: number;
}

export interface ReturnReasonRow {
  reason: string;
  returns: number;
  totalMinor: number;
}

const get = async <T>(slug: string, name: string, range: Range, extra = "") =>
  (
    await request<{ data: T }>(
      apiPath(slug, "admin", `/reports/${name}?from=${range.from}&to=${range.to}${range.includeImported ? "&includeImported=true" : ""}${extra}`),
    )
  ).data;

export const getSummary = (slug: string, range: Range) => get<Summary>(slug, "summary", range);
export const getSalesByDay = (slug: string, range: Range) => get<DaySales[]>(slug, "sales-by-day", range);
export const getPayments = (slug: string, range: Range) => get<PaymentRow[]>(slug, "payments", range);
export const getGst = (slug: string, range: Range) => get<GstRow[]>(slug, "gst", range);
export const getTopItems = (slug: string, range: Range, by: TopBy) => get<TopRow[]>(slug, "top-items", range, `&by=${by}&limit=10`);
export const getDiscounts = (slug: string, range: Range) => get<DiscountRow[]>(slug, "discounts", range);
export const getReturnReasons = (slug: string, range: Range) => get<ReturnReasonRow[]>(slug, "returns", range);

export interface TaxHeads {
  taxableMinor: number;
  igstMinor: number;
  cgstMinor: number;
  sgstMinor: number;
}

export interface RegisterRow extends TaxHeads {
  kind: "purchase" | "debit_note";
  id: string;
  date: string;
  number: string;
  supplierName: string;
  supplierGstin: string | null;
  supplierInvoiceNumber: string;
  otherChargesMinor: number;
  totalMinor: number;
}

export interface Gstr3b {
  outward: TaxHeads;
  inputCredit: TaxHeads;
  unregisteredPurchasesMinor: number;
  net: Omit<TaxHeads, "taxableMinor">;
}

export interface InvoiceRateRow extends TaxHeads {
  invoiceNumber: string;
  date: string;
  customerName: string;
  customerGstin: string | null;
  placeOfSupply: string;
  invoiceValueMinor: number;
  rateBp: number;
}

export interface B2csRow extends TaxHeads {
  placeOfSupply: string;
  isInterState: boolean;
  rateBp: number;
}

export interface CreditNoteRow extends TaxHeads {
  number: string;
  date: string;
  customerName: string | null;
  customerGstin: string | null;
  totalMinor: number;
}

export interface Gstr1 {
  b2b: InvoiceRateRow[];
  b2cl: InvoiceRateRow[];
  b2cs: B2csRow[];
  creditNotes: CreditNoteRow[];
  hsn: GstRow[];
}

export interface ProfitAndLoss {
  salesMinor: number;
  returnsMinor: number;
  netSalesMinor: number;
  costOfSalesMinor: number;
  grossProfitMinor: number;
  expensesMinor: number;
  expensesByCategory: Array<{ category: string; amountMinor: number }>;
  stockLossMinor: number;
  netProfitMinor: number;
}

export const getPurchaseRegister = (slug: string, range: Range) => get<RegisterRow[]>(slug, "purchases", range);
export const getGstr1 = (slug: string, range: Range) => get<Gstr1>(slug, "gstr1", range);
export const getGstr3b = (slug: string, range: Range) => get<Gstr3b>(slug, "gstr3b", range);
export const getProfit = (slug: string, range: Range) => get<ProfitAndLoss>(slug, "profit", range);
