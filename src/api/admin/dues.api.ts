import { apiPath, request } from "@/lib/api-client";

/* Admin zone — owners / managers: money owed to and by the store, by age. */

export type AgeBucket = "0-30" | "31-60" | "61-90" | "90+";
export type DueBucket = "not_due" | "1-30" | "31-60" | "61-90" | "90+";

export interface DuesSummary {
  receivable: { totalMinor: number; customers: number; buckets: Record<AgeBucket, number> };
  payable: { totalMinor: number; billsMinor: number; suppliers: number; buckets: Record<DueBucket, number> };
  creditNotes: { totalMinor: number; count: number };
}

export interface CustomerDue {
  customerId: string;
  name: string;
  phone: string;
  dueMinor: number;
  creditLimitMinor: number;
  oldestDate: string;
  oldestDays: number;
  buckets: Record<AgeBucket, number>;
}

export interface SupplierBillDue {
  purchaseId: string;
  number: string;
  supplierInvoiceNumber: string;
  supplierId: string;
  supplierName: string;
  dueDate: string;
  outstandingMinor: number;
  /** Below zero: due in that many days. */
  daysPastDue: number;
  bucket: DueBucket;
}

export interface OpenCreditNote {
  id: string;
  number: string;
  balanceMinor: number;
  totalMinor: number;
  createdAt: string;
  customerId: string | null;
  customerName: string | null;
  customerPhone: string | null;
}

const dues = async <T>(slug: string, path: string) => (await request<{ data: T }>(apiPath(slug, "admin", `/dues${path}`))).data;

export const getDuesSummary = (slug: string) => dues<DuesSummary>(slug, "/summary");
export const listCustomerDues = (slug: string) => dues<CustomerDue[]>(slug, "/customers");
export const listSupplierDues = (slug: string) => dues<SupplierBillDue[]>(slug, "/suppliers");
export const listOpenCreditNotes = (slug: string) => dues<OpenCreditNote[]>(slug, "/credit-notes");
