import { apiPath, request } from "@/lib/api-client";
import type { Paged } from "../types";
import type {
  Bill,
  BillInput,
  BillSummary,
  CartLine,
  CreditPaymentMode,
  Customer,
  CustomerLedger,
  Discount,
  LookupItem,
  Quote,
  StaffMember,
  StoreSettings,
} from "../retail.types";

/* Account zone — the counter: lookups, quotes, bills, customers, store settings. */

const post = (body: unknown, headers?: Record<string, string>) => ({ method: "POST", body: JSON.stringify(body), headers });

export const lookupBarcode = async (slug: string, barcode: string) =>
  (await request<{ data: LookupItem }>(apiPath(slug, "account", `/catalog/lookup?barcode=${encodeURIComponent(barcode)}`))).data;

export const searchItems = async (slug: string, query: string) =>
  (await request<{ data: LookupItem[] }>(apiPath(slug, "account", `/catalog/search?q=${encodeURIComponent(query)}`))).data;

export const quoteCart = async (slug: string, cart: { lines: CartLine[]; billDiscount?: Discount; placeOfSupply?: string }) =>
  (await request<{ data: Quote }>(apiPath(slug, "account", "/bills/quote"), post(cart))).data;

/** The idempotency key makes a double-tapped "Save" create one bill, not two. */
export const saveBill = async (slug: string, input: BillInput, idempotencyKey: string) =>
  (await request<{ data: Bill }>(apiPath(slug, "account", "/bills"), post(input, { "idempotency-key": idempotencyKey }))).data;

export const listBills = (slug: string, filter: { status?: string; page?: number; isReviewNeeded?: boolean }) => {
  const params = new URLSearchParams({
    page: String(filter.page ?? 1),
    pageSize: "25",
    ...(filter.status ? { status: filter.status } : {}),
    ...(filter.isReviewNeeded ? { isReviewNeeded: "true" } : {}),
  });
  return request<Paged<BillSummary>>(apiPath(slug, "account", `/bills?${params.toString()}`));
};

export const getBill = async (slug: string, id: string) => (await request<{ data: Bill }>(apiPath(slug, "account", `/bills/${encodeURIComponent(id)}`))).data;

export const discardHeldBill = (slug: string, id: string) => request<null>(apiPath(slug, "account", `/bills/${encodeURIComponent(id)}`), { method: "DELETE" });

export const findCustomer = async (slug: string, phone: string) =>
  (await request<{ data: Customer | null }>(apiPath(slug, "account", `/customers/lookup?phone=${encodeURIComponent(phone)}`))).data;

export const listStaff = async (slug: string) => (await request<{ data: StaffMember[] }>(apiPath(slug, "account", "/staff"))).data;

export const listCustomers = (slug: string, filter: { q?: string; hasDue?: boolean; includeArchived?: boolean; page?: number }) => {
  const params = new URLSearchParams({ page: String(filter.page ?? 1), pageSize: "25" });
  if (filter.q) params.set("q", filter.q);
  if (filter.hasDue) params.set("hasDue", "true");
  if (filter.includeArchived) params.set("includeArchived", "true");
  return request<Paged<Customer>>(apiPath(slug, "account", `/customers?${params.toString()}`));
};

export const getCustomerLedger = async (slug: string, id: string) =>
  (await request<{ data: CustomerLedger }>(apiPath(slug, "account", `/customers/${encodeURIComponent(id)}`))).data;

/** A payment just recorded, for its receipt. */
export interface ReceivedPayment {
  id: string;
  receiptNumber: string | null;
  mode: string;
  amountMinor: number;
  reference: string;
  at: string;
}

/** The idempotency key makes a double-tapped "Record payment" count once. */
export const receiveCreditPayment = async (
  slug: string,
  id: string,
  input: { amountMinor: number; mode: CreditPaymentMode; reference?: string; isAdvance?: boolean },
  idempotencyKey: string,
) =>
  (
    await request<{ data: Customer & { payment: ReceivedPayment } }>(
      apiPath(slug, "account", `/customers/${encodeURIComponent(id)}/payments`),
      post(input, { "idempotency-key": idempotencyKey }),
    )
  ).data;

export const getStoreSettings = async (slug: string) => (await request<{ data: StoreSettings }>(apiPath(slug, "account", "/store/settings"))).data;

export const setApprovalPin = (slug: string, pin: string) =>
  request<null>(apiPath(slug, "account", "/store/pin"), { method: "PUT", body: JSON.stringify({ pin }) });

export interface BillMessage {
  id: string;
  channel: string;
  to: string;
  status: "queued" | "sent" | "delivered" | "read" | "failed";
  error: string | null;
  isAutomatic: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Sends a saved bill on WhatsApp: to the customer's phone, or `phone` typed at the counter. */
export const sendBillOnWhatsapp = async (slug: string, id: string, phone?: string) =>
  (await request<{ data: BillMessage }>(apiPath(slug, "account", `/bills/${encodeURIComponent(id)}/whatsapp`), post(phone ? { phone } : {}))).data;

export const listBillMessages = async (slug: string, id: string) =>
  (await request<{ data: BillMessage[] }>(apiPath(slug, "account", `/bills/${encodeURIComponent(id)}/messages`))).data;

/** A link the customer opens to see this bill online (no sign-in), for the QR on the invoice. */
export const createBillLink = async (slug: string, id: string) =>
  (await request<{ data: { url: string; expiresAt: string } }>(apiPath(slug, "account", `/bills/${encodeURIComponent(id)}/link`), post({}))).data;
