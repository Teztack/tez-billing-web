import { apiPath, request } from "@/lib/api-client";

/* Account zone — returns and exchanges at the counter. Money in paise. */

export type RefundMode = "cash" | "upi" | "card" | "credit_note";
export type ReturnReason = "size_issue" | "defect" | "colour_mismatch" | "not_as_expected" | "changed_mind" | "other";

export interface BillMatch {
  id: string;
  invoiceNumber: string | null;
  finalizedAt: string | null;
  totalMinor: number;
  customerId: string | null;
}

export interface Refunds {
  modes: RefundMode[];
  note?: string;
}

export interface ReturnableLine {
  billLineId: string;
  description: string;
  sku: string;
  hsnCode: string;
  qty: number;
  returnedQty: number;
  unitPriceMinor: number;
  totalMinor: number;
  isDiscounted: boolean;
}

export interface Returnable {
  bill: BillMatch;
  daysSince: number;
  refunds: Refunds;
  lines: ReturnableLine[];
}

export interface Amounts {
  taxableMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  totalMinor: number;
}

export interface ReturnQuote extends Amounts {
  refunds: Refunds;
  lines: Array<Amounts & { billLineId: string; qty: number }>;
}

export interface CreditNote extends Amounts {
  id: string;
  number: string;
  billId: string;
  customerId: string | null;
  reason: ReturnReason;
  refundMode: RefundMode;
  notes: string;
  balanceMinor: number;
  createdAt: string;
  lines?: Array<Amounts & { billLineId: string; variantId: string; qty: number }>;
}

export interface ReturnInput {
  billId: string;
  lines: Array<{ billLineId: string; qty: number }>;
  reason: ReturnReason;
  refundMode: RefundMode;
  notes?: string;
}

const post = (body: unknown, headers?: Record<string, string>) => ({ method: "POST", body: JSON.stringify(body), headers });

export const findBillsForReturn = async (slug: string, q: string) =>
  (await request<{ data: BillMatch[] }>(apiPath(slug, "account", `/returns/bills?q=${encodeURIComponent(q)}`))).data;

export const getReturnable = async (slug: string, billId: string) =>
  (await request<{ data: Returnable }>(apiPath(slug, "account", `/returns/bills/${encodeURIComponent(billId)}`))).data;

export const quoteReturn = async (slug: string, body: { billId: string; lines: ReturnInput["lines"] }) =>
  (await request<{ data: ReturnQuote }>(apiPath(slug, "account", "/returns/quote"), post(body))).data;

export const createReturn = async (slug: string, input: ReturnInput, idempotencyKey: string) =>
  (await request<{ data: CreditNote }>(apiPath(slug, "account", "/returns"), post(input, { "idempotency-key": idempotencyKey }))).data;

export const listCreditNotes = async (slug: string) => (await request<{ data: CreditNote[] }>(apiPath(slug, "account", "/returns"))).data;

export const getCreditNote = async (slug: string, id: string) =>
  (await request<{ data: CreditNote }>(apiPath(slug, "account", `/returns/${encodeURIComponent(id)}`))).data;

export const getCreditNoteBalance = async (slug: string, number: string) =>
  (
    await request<{ data: { number: string; balanceMinor: number; totalMinor: number; createdAt: string } }>(
      apiPath(slug, "account", `/returns/credit-note?number=${encodeURIComponent(number)}`),
    )
  ).data;
