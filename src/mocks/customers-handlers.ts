import { http, HttpResponse } from "msw";
import type { CreditPaymentMode, Customer, LedgerEntry } from "@/api/retail.types";
import { STAFF } from "./data";

/*
  The mock API's customers: the staff list, customers with their credit (udhar) balance, the ledger and
  payments against it. Bills on credit (retail-handlers) raise a balance here. One customer starts owing
  money so the Customers screen has something to show.
*/

const zone = (path: string) => [`*/api/:slug/account${path}`, `*/api/account${path}`];
const problem = (status: number, code: string, message: string) => HttpResponse.json({ error: { code, message, requestId: "mock-req" } }, { status });
const PAGE_SIZE = 25;
const DAY_MS = 86_400_000;
const SEED_DAYS_AGO = 3;
const LOCAL_DIGITS = 10;
const RECEIPT_DIGITS = 5;

const customers = new Map<string, Customer>();
const ledgers = new Map<string, LedgerEntry[]>();

const seedAt = new Date(Date.now() - SEED_DAYS_AGO * DAY_MS).toISOString();
const CREDIT_FIELDS = { creditLimitMinor: 0, openingBalanceMinor: 0, isArchived: false, address: null };
const LEDGER_FIELDS = { receiptNumber: null, voidReason: null };

customers.set("c-priya", {
  id: "c-priya",
  phone: "9876543210",
  name: "Priya Raman",
  email: null,
  gstin: null,
  stateCode: null,
  creditDueMinor: 100_000,
  ...CREDIT_FIELDS,
});
ledgers.set("c-priya", [
  { kind: "bill", id: "b-seed", at: seedAt, label: "ACM/26-27/000042", reference: "", amountMinor: 100_000, isCancelled: false, ...LEDGER_FIELDS },
]);
customers.set("c-meena", {
  id: "c-meena",
  phone: "9123456780",
  name: "Meena Textiles",
  email: null,
  gstin: "33AABCM1234D1Z2",
  stateCode: "33",
  creditDueMinor: 0,
  ...CREDIT_FIELDS,
});

const EMPTY: Omit<Customer, "id" | "phone"> = { name: "", email: null, gstin: null, stateCode: null, creditDueMinor: 0, ...CREDIT_FIELDS };

export function upsertMockCustomer(input: { phone: string; name?: string; gstin?: string }): Customer {
  const phone = input.phone.replace(/\D/g, "").slice(-LOCAL_DIGITS);
  const found = [...customers.values()].find((c) => c.phone === phone) ?? { ...EMPTY, id: `c-${customers.size + 1}`, phone };
  const gstin = input.gstin?.toUpperCase();
  const next: Customer = { ...found, ...(input.name ? { name: input.name } : {}), ...(gstin ? { gstin, stateCode: gstin.slice(0, 2) } : {}) };
  customers.set(next.id, next);
  return next;
}

export function creditCustomer(id: string, amountMinor: number, bill: { id: string; number: string }): Customer {
  const c = customers.get(id);
  if (!c) throw new Error("unknown mock customer");
  const next = { ...c, creditDueMinor: c.creditDueMinor + amountMinor };
  customers.set(id, next);
  const entry: LedgerEntry = {
    kind: "bill",
    id: bill.id,
    at: new Date().toISOString(),
    label: bill.number,
    reference: "",
    amountMinor,
    isCancelled: false,
    ...LEDGER_FIELDS,
  };
  ledgers.set(id, [entry, ...(ledgers.get(id) ?? [])]);
  return next;
}

function matches(c: Customer, q: string): boolean {
  const text = q.trim().toLowerCase();
  if (!text) return true;
  const digits = text.replace(/\D/g, "");
  return c.name.toLowerCase().includes(text) || (digits.length > 0 && c.phone.includes(digits));
}

export const customerHandlers = [
  ...zone("/staff").map((p) => http.get(p, () => HttpResponse.json({ data: STAFF }))),
  ...zone("/customers").map((p) =>
    http.get(p, ({ request }) => {
      const url = new URL(request.url);
      const hasDue = url.searchParams.get("hasDue") === "true";
      const rows = [...customers.values()]
        .filter((c) => matches(c, url.searchParams.get("q") ?? "") && (!hasDue || c.creditDueMinor > 0))
        .sort((a, b) => b.creditDueMinor - a.creditDueMinor);
      return HttpResponse.json({ data: rows, page: { page: 1, pageSize: PAGE_SIZE, totalCount: rows.length, totalPages: 1 } });
    }),
  ),
  ...zone("/customers/:id").map((p) =>
    http.get(p, ({ params }) => {
      const c = customers.get(String(params.id));
      return c ? HttpResponse.json({ data: { customer: c, entries: ledgers.get(c.id) ?? [] } }) : problem(404, "not_found", "Customer not found");
    }),
  ),
  ...zone("/customers/:id/payments").map((p) =>
    http.post(p, async ({ params, request }) => {
      const c = customers.get(String(params.id));
      if (!c) return problem(404, "not_found", "Customer not found");
      const body = (await request.json()) as { amountMinor: number; mode: CreditPaymentMode; reference?: string; isAdvance?: boolean };
      if (body.amountMinor > c.creditDueMinor && !body.isAdvance)
        return problem(422, "validation_failed", "That is more than the customer owes; record it as an advance");
      const next = { ...c, creditDueMinor: c.creditDueMinor - body.amountMinor };
      customers.set(c.id, next);
      const entry: LedgerEntry = {
        kind: "payment",
        id: `p-${Date.now()}`,
        at: new Date().toISOString(),
        label: body.mode,
        reference: body.reference ?? "",
        amountMinor: -body.amountMinor,
        isCancelled: false,
        receiptNumber: `RCPT/26-27/${String(ledgers.get(c.id)?.length ?? 0).padStart(RECEIPT_DIGITS, "0")}`,
        voidReason: null,
      };
      ledgers.set(c.id, [entry, ...(ledgers.get(c.id) ?? [])]);
      const payment = {
        id: entry.id,
        receiptNumber: entry.receiptNumber,
        mode: body.mode,
        amountMinor: body.amountMinor,
        reference: entry.reference,
        at: entry.at,
      };
      return HttpResponse.json({ data: { ...next, payment } }, { status: 201 });
    }),
  ),
];
