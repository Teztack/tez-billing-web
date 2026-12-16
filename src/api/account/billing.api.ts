import { apiPath, request } from "@/lib/api-client";
import type { Paged } from "../types";
import type { Bill, BillInput, BillSummary, CartLine, Customer, Discount, LookupItem, Quote, StoreSettings } from "../retail.types";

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

export const listBills = (slug: string, filter: { status?: string; page?: number }) => {
  const params = new URLSearchParams({ page: String(filter.page ?? 1), pageSize: "25", ...(filter.status ? { status: filter.status } : {}) });
  return request<Paged<BillSummary>>(apiPath(slug, "account", `/bills?${params.toString()}`));
};

export const getBill = async (slug: string, id: string) => (await request<{ data: Bill }>(apiPath(slug, "account", `/bills/${encodeURIComponent(id)}`))).data;

export const discardHeldBill = (slug: string, id: string) => request<null>(apiPath(slug, "account", `/bills/${encodeURIComponent(id)}`), { method: "DELETE" });

export const findCustomer = async (slug: string, phone: string) =>
  (await request<{ data: Customer | null }>(apiPath(slug, "account", `/customers/lookup?phone=${encodeURIComponent(phone)}`))).data;

export const getStoreSettings = async (slug: string) => (await request<{ data: StoreSettings }>(apiPath(slug, "account", "/store/settings"))).data;

export const setApprovalPin = (slug: string, pin: string) =>
  request<null>(apiPath(slug, "account", "/store/pin"), { method: "PUT", body: JSON.stringify({ pin }) });
