import { apiPath, request } from "@/lib/api-client";
import type { Customer } from "../retail.types";

/* Admin zone — owners / managers: add customers with old udhar, credit limits, archive / delete, void payments. */

export interface CustomerFields {
  name?: string;
  gstin?: string | null;
  creditLimitMinor?: number;
  openingBalanceMinor?: number;
}

const send = (method: string, body?: unknown) => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });
const customerPath = (slug: string, path: string) => apiPath(slug, "admin", `/customers${path}`);
const id = (value: string) => encodeURIComponent(value);

export const createCustomer = async (slug: string, input: CustomerFields & { phone: string }) =>
  (await request<{ data: Customer }>(customerPath(slug, ""), send("POST", input))).data;

export const updateCustomer = async (slug: string, customerId: string, patch: CustomerFields & { isArchived?: boolean }) =>
  (await request<{ data: Customer }>(customerPath(slug, `/${id(customerId)}`), send("PATCH", patch))).data;

export const deleteCustomer = (slug: string, customerId: string) => request<null>(customerPath(slug, `/${id(customerId)}`), send("DELETE"));

export const voidCustomerPayment = (slug: string, customerId: string, paymentId: string, reason: string) =>
  request<{ data: unknown }>(customerPath(slug, `/${id(customerId)}/payments/${id(paymentId)}/void`), send("POST", { reason }));
