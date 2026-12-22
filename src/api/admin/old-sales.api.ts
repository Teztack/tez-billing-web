import { findCustomer } from "@/api/account/billing.api";
import { createCustomer, updateCustomer } from "@/api/admin/customers-admin.api";
import { apiPath, request } from "@/lib/api-client";

/*
  Admin zone — owners / managers: old sales from before Tezretail. Old bills come in as imported bills (their own
  number and date; nothing moves); a dues register sets each customer's opening balance (their old udhar).
*/

export interface ImportedBillRow {
  invoiceNumber: string;
  date: string;
  customer?: { phone: string; name?: string };
  lines: Array<{ description: string; hsnCode: string; qty: number; unitPriceMinor: number; rateBp: number; totalMinor?: number }>;
  totalMinor?: number;
}

export interface ImportOutcome {
  imported: number;
  /** `row` is the position in the rows sent (1-based). */
  problems: Array<{ row: number; message: string }>;
}

export const importOldBills = async (slug: string, rows: ImportedBillRow[], isDryRun: boolean) =>
  (await request<{ data: ImportOutcome }>(apiPath(slug, "admin", "/bills/import"), { method: "POST", body: JSON.stringify({ rows, isDryRun }) })).data;

/** One customer's old udhar: a new customer is added with it; an existing one gets it as their opening balance. */
export async function setOpeningDue(slug: string, due: { phone: string; name: string; openingBalanceMinor: number }): Promise<"added" | "updated"> {
  const existing = await findCustomer(slug, due.phone);
  if (existing) {
    await updateCustomer(slug, existing.id, { openingBalanceMinor: due.openingBalanceMinor, ...(existing.name ? {} : { name: due.name }) });
    return "updated";
  }
  await createCustomer(slug, { phone: due.phone, name: due.name, openingBalanceMinor: due.openingBalanceMinor });
  return "added";
}
