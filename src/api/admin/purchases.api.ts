import { apiPath, request } from "@/lib/api-client";
import type { Paged } from "../types";

/* Admin zone — owners / managers: suppliers, purchases, payments to suppliers and returns (debit notes). */

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  phone: string;
  email: string | null;
  gstin: string | null;
  stateCode: string | null;
  address: string;
  notes: string;
  /** What the store owes them (negative = an advance paid). */
  balanceDueMinor: number;
  openingBalanceMinor: number;
  /** Days after a bill's date that it is due (0 = on receipt). */
  creditTermsDays: number;
  isArchived: boolean;
  createdAt: string;
}

export interface SupplierInput {
  name: string;
  contactName?: string;
  phone?: string;
  gstin?: string | null;
  stateCode?: string | null;
  address?: string;
  notes?: string;
  openingBalanceMinor?: number;
  creditTermsDays?: number;
}

export type SupplierPaymentMode = "cash" | "upi" | "bank" | "cheque";

export interface SupplierLedgerEntry {
  kind: "opening" | "purchase" | "payment" | "debit_note";
  id: string;
  date: string;
  label: string;
  reference: string;
  amountMinor: number;
  isCancelled: boolean;
  balanceAfterMinor: number;
}

export interface PurchaseAmounts {
  taxableMinor: number;
  cgstMinor: number;
  sgstMinor: number;
  igstMinor: number;
  totalMinor: number;
}

export interface PurchaseSummary extends PurchaseAmounts {
  id: string;
  number: string;
  status: "final" | "cancelled";
  supplierId: string;
  supplierName: string;
  supplierInvoiceNumber: string;
  supplierInvoiceDate: string;
  isInterState: boolean;
  otherChargesMinor: number;
  roundOffMinor: number;
  paidMinor: number;
  returnedMinor: number;
  /** Left to pay on this bill. */
  outstandingMinor: number;
  dueDate: string;
  notes: string;
  cancelReason: string | null;
  createdAt: string;
}

export interface PurchaseLine extends PurchaseAmounts {
  position: number;
  variantId: string;
  sku: string;
  description: string;
  hsnCode: string;
  qty: number;
  unitCostMinor: number;
  landedUnitCostMinor: number;
  rateBp: number;
}

export interface Purchase extends PurchaseSummary {
  supplier: Supplier;
  lines: Array<PurchaseLine & { returnedQty: number }>;
}

export interface PurchaseInput {
  supplierId: string;
  supplierInvoiceNumber: string;
  supplierInvoiceDate: string;
  lines: Array<{ variantId: string; qty: number; unitCostMinor: number; rateBp?: number; priceMinor?: number; mrpMinor?: number }>;
  otherChargesMinor?: number;
  notes?: string;
  payment?: { amountMinor: number; mode: SupplierPaymentMode; reference?: string };
}

export interface DebitNote extends PurchaseAmounts {
  id: string;
  number: string;
  noteDate: string;
  supplierName: string;
  purchaseId: string;
  purchaseNumber: string;
  reason: string;
  createdAt: string;
}

const send = (method: string, body: unknown, idempotencyKey?: string) => ({
  method,
  body: JSON.stringify(body),
  headers: idempotencyKey ? { "idempotency-key": idempotencyKey } : undefined,
});
const PAGE_SIZE = 25;
const admin = (slug: string, path: string) => apiPath(slug, "admin", path);
const id = (value: string) => encodeURIComponent(value);

export const listSuppliers = (slug: string, filter: { q?: string; hasDue?: boolean; page?: number; pageSize?: number }) => {
  const params = new URLSearchParams({ page: String(filter.page ?? 1), pageSize: String(filter.pageSize ?? PAGE_SIZE) });
  if (filter.q) params.set("q", filter.q);
  if (filter.hasDue) params.set("hasDue", "true");
  return request<Paged<Supplier>>(admin(slug, `/suppliers?${params.toString()}`));
};

export const createSupplier = async (slug: string, input: SupplierInput) =>
  (await request<{ data: Supplier }>(admin(slug, "/suppliers"), send("POST", input))).data;

export const updateSupplier = async (slug: string, supplierId: string, patch: Partial<SupplierInput> & { isArchived?: boolean }) =>
  (await request<{ data: Supplier }>(admin(slug, `/suppliers/${id(supplierId)}`), send("PATCH", patch))).data;

export const getSupplierLedger = async (slug: string, supplierId: string) =>
  (await request<{ data: { supplier: Supplier; entries: SupplierLedgerEntry[] } }>(admin(slug, `/suppliers/${id(supplierId)}/ledger`))).data;

export const paySupplier = async (
  slug: string,
  supplierId: string,
  input: { amountMinor: number; mode: SupplierPaymentMode; reference?: string; paidOn?: string; settle?: Array<{ purchaseId: string; amountMinor: number }> },
  idempotencyKey: string,
) => (await request<{ data: Supplier }>(admin(slug, `/suppliers/${id(supplierId)}/payments`), send("POST", input, idempotencyKey))).data;

export const listPurchases = (
  slug: string,
  filter: { q?: string; status?: string; supplierId?: string; isOpen?: boolean; isOverdue?: boolean; page?: number },
) => {
  const params = new URLSearchParams({ page: String(filter.page ?? 1), pageSize: String(PAGE_SIZE) });
  for (const key of ["q", "status", "supplierId"] as const) {
    const value = filter[key];
    if (value) params.set(key, value);
  }
  if (filter.isOpen) params.set("isOpen", "true");
  if (filter.isOverdue) params.set("isOverdue", "true");
  return request<Paged<PurchaseSummary>>(admin(slug, `/purchases?${params.toString()}`));
};

export const getPurchase = async (slug: string, purchaseId: string) => (await request<{ data: Purchase }>(admin(slug, `/purchases/${id(purchaseId)}`))).data;

export const createPurchase = async (slug: string, input: PurchaseInput, idempotencyKey: string) =>
  (await request<{ data: Purchase }>(admin(slug, "/purchases"), send("POST", input, idempotencyKey))).data;

export const cancelPurchase = async (slug: string, purchaseId: string, reason: string) =>
  (await request<{ data: Purchase }>(admin(slug, `/purchases/${id(purchaseId)}/cancel`), send("POST", { reason }))).data;

export const returnToSupplier = async (
  slug: string,
  purchaseId: string,
  input: { lines: Array<{ position: number; qty: number }>; reason: string },
  idempotencyKey: string,
) => (await request<{ data: DebitNote }>(admin(slug, `/purchases/${id(purchaseId)}/returns`), send("POST", input, idempotencyKey))).data;

export const listDebitNotes = async (slug: string, filter: { purchaseId?: string; supplierId?: string }) => {
  const params = new URLSearchParams({ pageSize: "100" });
  if (filter.purchaseId) params.set("purchaseId", filter.purchaseId);
  if (filter.supplierId) params.set("supplierId", filter.supplierId);
  return (await request<Paged<DebitNote>>(admin(slug, `/debit-notes?${params.toString()}`))).data;
};

export const deleteSupplier = (slug: string, supplierId: string) => request<null>(admin(slug, `/suppliers/${id(supplierId)}`), { method: "DELETE" });

export const voidSupplierPayment = (slug: string, supplierId: string, paymentId: string, reason: string) =>
  request<{ data: unknown }>(admin(slug, `/suppliers/${id(supplierId)}/payments/${id(paymentId)}/void`), send("POST", { reason }));
