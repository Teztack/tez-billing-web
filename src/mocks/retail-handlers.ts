import { http, HttpResponse } from "msw";
import type { Bill, BillInput, LookupItem, Quote } from "@/api/retail.types";
import { creditCustomer, upsertMockCustomer } from "./customers-handlers";
import { installClothing, mockAttributes } from "./catalog-setup";
import { ITEMS, STAFF, STORE_SETTINGS, USERS } from "./data";

/*
  The mock API's counter routes: enough of the real behaviour for the screens,
  unit tests and Playwright journeys (inclusive 5% GST, intra-state, no rounding
  needed for the fixture prices). The real rules are tested in the API repo.
*/

const RATE_BP = 500;
const BP = 10_000;
const zone = (z: string, path: string) => [`*/api/:slug/${z}${path}`, `*/api/${z}${path}`];
const notFound = (what: string) => HttpResponse.json({ error: { code: "not_found", message: `${what} not found`, requestId: "mock-req" } }, { status: 404 });

const ON_HAND = 10;
const INVOICE_DIGITS = 6;

function itemFor(variantId: string): LookupItem {
  const item = ITEMS.find((i) => i.id === variantId) ?? ITEMS.at(0);
  if (!item) throw new Error("the mock catalog is empty");
  return item;
}

function priceLine(l: { variantId: string; qty: number }) {
  const item = itemFor(l.variantId);
  const totalMinor = item.priceMinor * l.qty;
  const taxableMinor = Math.round((totalMinor * BP) / (BP + RATE_BP));
  const tax = totalMinor - taxableMinor;
  const half = Math.floor(tax / 2);
  return {
    variantId: l.variantId,
    sku: item.sku,
    description: item.styleName,
    hsnCode: item.hsnCode,
    qty: l.qty,
    mrpMinor: item.mrpMinor,
    unitPriceMinor: item.priceMinor,
    onHand: ON_HAND,
    isShort: l.qty > ON_HAND,
    offerName: null,
    grossMinor: totalMinor,
    netMinor: totalMinor,
    lineDiscountMinor: 0,
    billDiscountMinor: 0,
    taxableMinor,
    rateBp: RATE_BP,
    cgstMinor: half,
    sgstMinor: tax - half,
    igstMinor: 0,
    totalMinor,
  };
}

function quote(lines: Array<{ variantId: string; qty: number }>): Quote {
  const priced = lines.map(priceLine);
  const sum = (pick: (l: (typeof priced)[number]) => number) => priced.reduce((a, l) => a + pick(l), 0);
  return {
    lines: priced,
    grossMinor: sum((l) => l.grossMinor),
    discountMinor: 0,
    taxableMinor: sum((l) => l.taxableMinor),
    cgstMinor: sum((l) => l.cgstMinor),
    sgstMinor: sum((l) => l.sgstMinor),
    igstMinor: 0,
    roundOffMinor: 0,
    totalMinor: sum((l) => l.totalMinor),
    discountBp: 0,
    needsApproval: false,
    pricingMode: "inclusive",
    billOffer: null,
    couponCode: null,
  };
}

/** The mock's one coupon: WELCOME10, 10% off the bill (rounded to the rupee). Any other code is refused. */
export const MOCK_COUPON = "WELCOME10";
const COUPON_BP = 1000;
const RUPEE = 100;

function withCoupon(q: Quote, code: string | undefined): Quote | null {
  if (!code) return q;
  if (code.toUpperCase() !== MOCK_COUPON) return null;
  const off = Math.round((q.totalMinor * COUPON_BP) / BP / RUPEE) * RUPEE;
  return {
    ...q,
    discountMinor: q.discountMinor + off,
    totalMinor: q.totalMinor - off,
    couponCode: MOCK_COUPON,
    billOffer: { offerId: "offer-welcome", offerName: "Welcome 10%", discountMinor: off },
  };
}

const couponRefused = (code: string) =>
  HttpResponse.json(
    { error: { code: "coupon_invalid", message: `Coupon ${code.toUpperCase()} isn't valid, or has ended`, requestId: "mock-req" } },
    { status: 422 },
  );

const bills = new Map<string, Bill>();

/** A bill saved through the mock counter (for the WhatsApp mocks). */
export const mockBill = (id: string) => bills.get(id);

const invoiceNumberFor = (n: number) => `ACM/25-26/${String(n).padStart(INVOICE_DIGITS, "0")}`;

const creditOf = (input: BillInput, isFinal: boolean) => (isFinal ? (input.payments?.find((p) => p.mode === "credit")?.amountMinor ?? 0) : 0);

/** The bill's customer, with any credit (udhar) added to what they owe. */
function customerOf(input: BillInput, credit: number, bill: { id: string; number: string }) {
  const found = input.customer ? upsertMockCustomer(input.customer) : null;
  return found && credit > 0 ? creditCustomer(found.id, credit, bill) : found;
}

const staffOf = (input: BillInput) => ({
  salespersonUserId: input.salespersonUserId ?? null,
  sourceBillId: input.sourceBillId ?? null,
  cashierName: USERS[0]?.name ?? "",
  salespersonName: STAFF.find((s) => s.userId === input.salespersonUserId)?.name ?? null,
});

/** The customer, credit and staff names on a mock bill. */
function peopleOf(input: BillInput, bill: { id: string; number: string; isFinal: boolean; totalMinor: number }) {
  const credit = creditOf(input, bill.isFinal);
  const customer = customerOf(input, credit, bill);
  return {
    customerId: customer?.id ?? null,
    customer,
    paidMinor: bill.isFinal ? bill.totalMinor - credit : 0,
    creditMinor: credit,
    ...staffOf(input),
  };
}

/** The mock's price for a bill: the plain quote, with the coupon when it is the mock's one. */
function priced(input: BillInput): Quote {
  const plain = quote(input.lines);
  return withCoupon(plain, input.couponCode) ?? plain;
}

function toBill(input: BillInput): Bill {
  const q = priced(input);
  const id = `b-${bills.size + 1}`;
  const isFinal = input.action === "finalize";
  const now = new Date().toISOString();
  const number = invoiceNumberFor(bills.size + 1);
  return {
    ...q,
    id,
    status: isFinal ? "final" : "held",
    invoiceNumber: isFinal ? number : null,
    counter: input.counter ?? "Counter 1",
    cashierUserId: "u-owner",
    approvedByUserId: null,
    placeOfSupply: "33",
    billDiscountKind: null,
    billDiscountValue: null,
    currency: "INR",
    notes: input.notes ?? "",
    cancelReason: null,
    createdAt: now,
    finalizedAt: isFinal ? now : null,
    cancelledAt: null,
    deviceId: null,
    reviewNote: null,
    isReviewNeeded: false,
    reviewedAt: null,
    offerName: q.billOffer?.offerName ?? null,
    couponCode: q.couponCode,
    isImported: false,
    lines: q.lines.map((l, i) => ({
      ...l,
      position: i + 1,
      axes: ITEMS.find((it) => it.id === l.variantId)?.axes ?? {},
      discountKind: null,
      discountValue: null,
      offerId: null,
      offerName: null,
    })),
    payments: input.payments?.map((p) => ({ ...p, reference: p.reference ?? "" })) ?? [],
    ...peopleOf(input, { id, number, isFinal, totalMinor: q.totalMinor }),
  };
}

/** A bill phone A issued offline with a discount past the cashier's limit: synced, recorded, flagged for review. */
export const OFFLINE_BILL_ID = "b-offline-1";

function seedOfflineBill() {
  const item = ITEMS[0];
  if (!item) return;
  const bill = toBill({ action: "finalize", lines: [{ variantId: item.id, qty: 1 }], payments: [{ mode: "cash", amountMinor: item.priceMinor }] });
  bills.set(OFFLINE_BILL_ID, {
    ...bill,
    id: OFFLINE_BILL_ID,
    invoiceNumber: "ACMA/26-27/00041",
    counter: "Phone",
    deviceId: "dev-1",
    reviewNote: "Billed offline: Discount of 20% is over the 10% limit",
    isReviewNeeded: true,
  });
}

seedOfflineBill();

export const retailHandlers = [
  ...zone("account", "/me").map((p) =>
    http.get(p, () => HttpResponse.json({ data: { userId: USERS[0]?.id, name: USERS[0]?.name, email: USERS[0]?.email, role: "owner" } })),
  ),
  ...zone("account", "/store/settings").map((p) => http.get(p, () => HttpResponse.json({ data: STORE_SETTINGS }))),
  ...zone("account", "/catalog/lookup").map((p) =>
    http.get(p, ({ request }) => {
      const item = ITEMS.find((i) => i.barcode === new URL(request.url).searchParams.get("barcode"));
      return item ? HttpResponse.json({ data: item }) : notFound("Item with this barcode");
    }),
  ),
  ...zone("account", "/catalog/search").map((p) =>
    http.get(p, ({ request }) => {
      const q = (new URL(request.url).searchParams.get("q") ?? "").toLowerCase();
      return HttpResponse.json({ data: ITEMS.filter((i) => `${i.styleName} ${i.styleCode} ${i.sku}`.toLowerCase().includes(q)) });
    }),
  ),
  // Suggestions: the mock store has one style, so best sellers and a customer's usual are its two sizes
  ...zone("account", "/catalog/popular").map((p) => http.get(p, () => HttpResponse.json({ data: ITEMS }))),
  ...zone("account", "/catalog/also-bought").map((p) => http.get(p, () => HttpResponse.json({ data: [] }))),
  ...zone("account", "/catalog/usual").map((p) => http.get(p, () => HttpResponse.json({ data: ITEMS }))),
  ...zone("account", "/bills/quote").map((p) =>
    http.post(p, async ({ request }) => {
      const input = (await request.json()) as BillInput;
      const priced = withCoupon(quote(input.lines), input.couponCode);
      return priced ? HttpResponse.json({ data: priced }) : couponRefused(input.couponCode ?? "");
    }),
  ),
  ...zone("account", "/bills").map((p) =>
    http.post(p, async ({ request }) => {
      const bill = toBill((await request.json()) as BillInput);
      bills.set(bill.id, bill);
      return HttpResponse.json({ data: bill }, { status: 201 });
    }),
  ),
  ...zone("account", "/bills").map((p) =>
    http.get(p, ({ request }) => {
      const query = new URL(request.url).searchParams;
      const status = query.get("status");
      const isReview = query.get("isReviewNeeded") === "true";
      const list = [...bills.values()].filter((b) => (!status || b.status === status) && (!isReview || b.isReviewNeeded)).reverse();
      return HttpResponse.json({ data: list, page: { page: 1, pageSize: 25, totalCount: list.length, totalPages: 1 } });
    }),
  ),
  ...zone("account", "/bills/:id").map((p) =>
    http.get(p, ({ params }) => (bills.has(String(params.id)) ? HttpResponse.json({ data: bills.get(String(params.id)) }) : notFound("Bill"))),
  ),
  ...zone("admin", "/bills/:id/reviewed").map((p) =>
    http.post(p, ({ params }) => {
      const bill = bills.get(String(params.id));
      if (!bill?.reviewNote) return notFound("Bill to review");
      const reviewed = { ...bill, isReviewNeeded: false, reviewedAt: new Date().toISOString() };
      bills.set(reviewed.id, reviewed);
      return HttpResponse.json({ data: reviewed });
    }),
  ),
  ...zone("admin", "/catalog/attributes").map((p) => http.get(p, () => HttpResponse.json({ data: mockAttributes() }))),
  ...zone("admin", "/catalog/domains").map((p) => http.post(p, () => HttpResponse.json({ data: { added: installClothing() } }))),
  ...zone("admin", "/catalog/styles").map((p) =>
    http.get(p, () => HttpResponse.json({ data: [], page: { page: 1, pageSize: 25, totalCount: 0, totalPages: 0 } })),
  ),
];
