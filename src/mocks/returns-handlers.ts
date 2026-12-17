import { http, HttpResponse } from "msw";
import type { CreditNote, Returnable, ReturnInput } from "@/api/account/returns.api";

/*
  The mock API's returns: one saved bill (ACM/26-27/000099, two kurtas sold
  yesterday) to return against. Credit notes live in memory per server run.
*/

const zone = (z: string, path: string) => [`*/api/:slug/${z}${path}`, `*/api/${z}${path}`];
const notFound = (what: string) => HttpResponse.json({ error: { code: "not_found", message: `${what} not found`, requestId: "mock-req" } }, { status: 404 });

const PRICE = 129_900;
const TAXABLE = 123_714;
const DAY_MS = 86_400_000;
const NUMBER_DIGITS = 7;

const BILL: Returnable = {
  bill: {
    id: "b-fixture",
    invoiceNumber: "ACM/26-27/000099",
    finalizedAt: new Date(Date.now() - DAY_MS).toISOString(),
    totalMinor: 2 * PRICE,
    customerId: null,
  },
  daysSince: 1,
  refunds: { modes: ["cash", "upi", "card", "credit_note"] },
  lines: [
    {
      billLineId: "bl-1",
      description: "Cotton Kurta · M / Navy",
      sku: "KRT101-M-NAVY",
      hsnCode: "6211",
      qty: 2,
      returnedQty: 0,
      unitPriceMinor: PRICE,
      totalMinor: 2 * PRICE,
      isDiscounted: false,
    },
  ],
};

const notes = new Map<string, CreditNote>();

function amountsFor(qty: number) {
  const tax = PRICE - TAXABLE;
  const cgst = Math.floor(tax / 2);
  return { taxableMinor: TAXABLE * qty, cgstMinor: cgst * qty, sgstMinor: (tax - cgst) * qty, igstMinor: 0, totalMinor: PRICE * qty };
}

function toNote(input: ReturnInput): CreditNote {
  const qty = input.lines.reduce((a, l) => a + l.qty, 0);
  const amounts = amountsFor(qty);
  const id = `cn-${notes.size + 1}`;
  return {
    id,
    number: `CN/26-27/${String(notes.size + 1).padStart(NUMBER_DIGITS, "0")}`,
    billId: input.billId,
    customerId: null,
    reason: input.reason,
    refundMode: input.refundMode,
    notes: input.notes ?? "",
    ...amounts,
    balanceMinor: input.refundMode === "credit_note" ? amounts.totalMinor : 0,
    createdAt: new Date().toISOString(),
    lines: input.lines.map((l) => ({ ...amountsFor(l.qty), billLineId: l.billLineId, variantId: "v-krt-m", qty: l.qty })),
  };
}

export const returnsHandlers = [
  ...zone("account", "/returns/bills").map((p) =>
    http.get(p, ({ request }) =>
      HttpResponse.json({ data: new URL(request.url).searchParams.get("q")?.toUpperCase() === BILL.bill.invoiceNumber ? [BILL.bill] : [] }),
    ),
  ),
  ...zone("account", "/returns/bills/:id").map((p) =>
    http.get(p, ({ params }) => (params.id === BILL.bill.id ? HttpResponse.json({ data: BILL }) : notFound("Bill"))),
  ),
  ...zone("account", "/returns/quote").map((p) =>
    http.post(p, async ({ request }) => {
      const body = (await request.json()) as { lines: ReturnInput["lines"] };
      const qty = body.lines.reduce((a, l) => a + l.qty, 0);
      return HttpResponse.json({ data: { ...amountsFor(qty), refunds: BILL.refunds, lines: body.lines.map((l) => ({ ...amountsFor(l.qty), ...l })) } });
    }),
  ),
  ...zone("account", "/returns/credit-note").map((p) =>
    http.get(p, ({ request }) => {
      const number = new URL(request.url).searchParams.get("number")?.toUpperCase();
      const note = [...notes.values()].find((n) => n.number === number);
      return note
        ? HttpResponse.json({ data: { number: note.number, balanceMinor: note.balanceMinor, totalMinor: note.totalMinor, createdAt: note.createdAt } })
        : notFound("Credit note");
    }),
  ),
  ...zone("account", "/returns").map((p) =>
    http.post(p, async ({ request }) => {
      const note = toNote((await request.json()) as ReturnInput);
      notes.set(note.id, note);
      return HttpResponse.json({ data: note }, { status: 201 });
    }),
  ),
  ...zone("account", "/returns").map((p) => http.get(p, () => HttpResponse.json({ data: [...notes.values()].reverse() }))),
  ...zone("account", "/returns/:id").map((p) =>
    http.get(p, ({ params }) => (notes.has(String(params.id)) ? HttpResponse.json({ data: notes.get(String(params.id)) }) : notFound("Credit note"))),
  ),
];
