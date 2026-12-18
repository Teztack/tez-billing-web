import { http, HttpResponse } from "msw";
import type { Purchase, PurchaseInput, Supplier, SupplierLedgerEntry } from "@/api/admin/purchases.api";
import { ITEMS } from "./data";

/*
  The mock API's suppliers and purchases: enough for the screens and the Playwright journeys. A purchase at
  5% GST within the state; what is bought adds to what the store owes. The real rules (average cost, GST,
  bill-wise settling) are tested in the API repo.
*/

const zone = (path: string) => [`*/api/:slug/admin${path}`, `*/api/admin${path}`];
const notFound = (what: string) => HttpResponse.json({ error: { code: "not_found", message: `${what} not found`, requestId: "mock-req" } }, { status: 404 });
const page = <T>(data: T[]) => ({ data, page: { page: 1, pageSize: 25, totalCount: data.length, totalPages: 1 } });
const TODAY = () => new Date().toISOString().slice(0, 10);
const RATE_BP = 500;
const BP = 10_000;
const NUMBER_DIGITS = 4;

const suppliers = new Map<string, Supplier>();
const ledgers = new Map<string, SupplierLedgerEntry[]>();
const purchases = new Map<string, Purchase>();

const newSupplier = (id: string, name: string, extra: Partial<Supplier> = {}): Supplier => ({
  id,
  name,
  contactName: "",
  phone: "",
  email: null,
  gstin: null,
  stateCode: "33",
  address: "",
  notes: "",
  balanceDueMinor: 0,
  openingBalanceMinor: 0,
  creditTermsDays: 0,
  isArchived: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  ...extra,
});

suppliers.set("sup-1", newSupplier("sup-1", "Tiruppur Knits", { gstin: "33AAACT1234A1Z5", balanceDueMinor: 250_000, creditTermsDays: 30 }));
ledgers.set("sup-1", [
  {
    kind: "opening",
    id: "sup-1",
    date: "2026-01-01",
    label: "Opening balance",
    reference: "",
    amountMinor: 250_000,
    isCancelled: false,
    balanceAfterMinor: 250_000,
  },
]);

function addToLedger(supplierId: string, entry: Omit<SupplierLedgerEntry, "balanceAfterMinor">) {
  const supplier = suppliers.get(supplierId);
  if (!supplier) return;
  const balance = supplier.balanceDueMinor + entry.amountMinor;
  suppliers.set(supplierId, { ...supplier, balanceDueMinor: balance });
  ledgers.set(supplierId, [{ ...entry, balanceAfterMinor: balance }, ...(ledgers.get(supplierId) ?? [])]);
}

type LineInput = PurchaseInput["lines"][number];

/** The mock catalog's item (the first one for an unknown id). */
function itemOf(variantId: string) {
  const item = ITEMS.find((it) => it.id === variantId) ?? ITEMS[0];
  if (!item) throw new Error("the mock catalog is empty");
  return item;
}

function purchaseLine(l: LineInput, i: number) {
  const item = itemOf(l.variantId);
  const rateBp = l.rateBp ?? RATE_BP;
  const taxableMinor = l.qty * l.unitCostMinor;
  const tax = Math.round((taxableMinor * rateBp) / BP);
  const half = Math.floor(tax / 2);
  return {
    position: i + 1,
    variantId: l.variantId,
    sku: item.sku,
    description: `${item.styleName} · ${Object.values(item.axes).join(" / ")}`,
    hsnCode: item.hsnCode,
    qty: l.qty,
    unitCostMinor: l.unitCostMinor,
    landedUnitCostMinor: l.unitCostMinor,
    rateBp,
    taxableMinor,
    cgstMinor: half,
    sgstMinor: tax - half,
    igstMinor: 0,
    totalMinor: taxableMinor + tax,
    returnedQty: 0,
  };
}

function buildPurchase(input: PurchaseInput, supplier: Supplier): Purchase {
  const lines = input.lines.map(purchaseLine);

  const sum = (pick: (l: (typeof lines)[number]) => number) => lines.reduce((a, l) => a + pick(l), 0);
  const totalMinor = sum((l) => l.totalMinor) + (input.otherChargesMinor ?? 0);
  const paidMinor = input.payment?.amountMinor ?? 0;
  return {
    id: `pur-${purchases.size + 1}`,
    number: `PUR/26-27/${String(purchases.size + 1).padStart(NUMBER_DIGITS, "0")}`,
    status: "final",
    supplierId: supplier.id,
    supplierName: supplier.name,
    supplierInvoiceNumber: input.supplierInvoiceNumber,
    supplierInvoiceDate: input.supplierInvoiceDate,
    isInterState: false,
    taxableMinor: sum((l) => l.taxableMinor),
    cgstMinor: sum((l) => l.cgstMinor),
    sgstMinor: sum((l) => l.sgstMinor),
    igstMinor: 0,
    otherChargesMinor: input.otherChargesMinor ?? 0,
    roundOffMinor: 0,
    totalMinor,
    paidMinor,
    returnedMinor: 0,
    outstandingMinor: totalMinor - paidMinor,
    dueDate: input.supplierInvoiceDate,
    notes: input.notes ?? "",
    cancelReason: null,
    createdAt: new Date().toISOString(),
    supplier,
    lines,
  };
}

const supplierHandlers = [
  ...zone("/suppliers").map((p) =>
    http.get(p, ({ request }) => {
      const url = new URL(request.url);
      const q = (url.searchParams.get("q") ?? "").toLowerCase();
      const hasDue = url.searchParams.get("hasDue") === "true";
      const rows = [...suppliers.values()].filter((s) => !s.isArchived && s.name.toLowerCase().includes(q) && (!hasDue || s.balanceDueMinor > 0));
      return HttpResponse.json(page(rows));
    }),
  ),
  ...zone("/suppliers").map((p) =>
    http.post(p, async ({ request }) => {
      const body = (await request.json()) as Partial<Supplier> & { name: string; openingBalanceMinor?: number };
      const id = `sup-${suppliers.size + 1}`;
      const opening = body.openingBalanceMinor ?? 0;
      const supplier = newSupplier(id, body.name, { ...body, balanceDueMinor: opening, openingBalanceMinor: opening, createdAt: new Date().toISOString() });
      suppliers.set(id, supplier);
      ledgers.set(id, [
        { kind: "opening", id, date: TODAY(), label: "Opening balance", reference: "", amountMinor: opening, isCancelled: false, balanceAfterMinor: opening },
      ]);
      return HttpResponse.json({ data: supplier }, { status: 201 });
    }),
  ),
  ...zone("/suppliers/:id").map((p) =>
    http.get(p, ({ params }) => {
      const s = suppliers.get(String(params.id));
      return s ? HttpResponse.json({ data: s }) : notFound("Supplier");
    }),
  ),
  ...zone("/suppliers/:id/ledger").map((p) =>
    http.get(p, ({ params }) => {
      const s = suppliers.get(String(params.id));
      return s ? HttpResponse.json({ data: { supplier: s, entries: ledgers.get(s.id) ?? [] } }) : notFound("Supplier");
    }),
  ),
  ...zone("/suppliers/:id/payments").map((p) =>
    http.post(p, async ({ params, request }) => {
      const id = String(params.id);
      if (!suppliers.has(id)) return notFound("Supplier");
      const body = (await request.json()) as { amountMinor: number; mode: string; reference?: string };
      addToLedger(id, {
        kind: "payment",
        id: `pay-${Date.now()}`,
        date: TODAY(),
        label: body.mode,
        reference: body.reference ?? "",
        amountMinor: -body.amountMinor,
        isCancelled: false,
      });
      return HttpResponse.json({ data: suppliers.get(id) }, { status: 201 });
    }),
  ),
];

const purchaseHandlers = [
  ...zone("/purchases").map((p) => http.get(p, () => HttpResponse.json(page([...purchases.values()].reverse())))),
  ...zone("/purchases").map((p) =>
    http.post(p, async ({ request }) => {
      const input = (await request.json()) as PurchaseInput;
      const supplier = suppliers.get(input.supplierId);
      if (!supplier) return notFound("Supplier");
      const purchase = buildPurchase(input, supplier);
      purchases.set(purchase.id, purchase);
      const entry = {
        kind: "purchase" as const,
        id: purchase.id,
        date: purchase.supplierInvoiceDate,
        label: purchase.number,
        reference: purchase.supplierInvoiceNumber,
        isCancelled: false,
      };
      addToLedger(supplier.id, { ...entry, amountMinor: purchase.totalMinor - purchase.paidMinor });
      return HttpResponse.json({ data: purchase }, { status: 201 });
    }),
  ),
  ...zone("/purchases/:id").map((p) =>
    http.get(p, ({ params }) => {
      const purchase = purchases.get(String(params.id));
      return purchase ? HttpResponse.json({ data: purchase }) : notFound("Purchase");
    }),
  ),
  ...zone("/debit-notes").map((p) => http.get(p, () => HttpResponse.json(page([])))),
];

export const purchasesHandlers = [...supplierHandlers, ...purchaseHandlers];
