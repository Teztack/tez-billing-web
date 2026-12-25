import { http, HttpResponse } from "msw";
import type { BillMessage } from "@/api/account/billing.api";
import type { EBill } from "@/api/public/e-bill.api";
import { ITEMS, STORE_SETTINGS } from "./data";
import { mockBill } from "./retail-handlers";

/*
  The mock API's WhatsApp side: sending a saved bill (it shows as sent straight away, so the screen stops
  polling) and the public e-bill page. One e-bill link works: /b/mock-ebill. Delivery, templates and the
  webhook are tested in the API repo.
*/

const zone = (z: string, path: string) => [`*/api/:slug/${z}${path}`, `*/api/${z}${path}`];
const notFound = (what: string) => HttpResponse.json({ error: { code: "not_found", message: `${what} not found`, requestId: "mock-req" } }, { status: 404 });
const invalid = (message: string) => HttpResponse.json({ error: { code: "validation_failed", message, requestId: "mock-req" } }, { status: 422 });

export const MOCK_EBILL_TOKEN = "mock-ebill";
const COUNTRY_CODE = "91";
const LOCAL_DIGITS = 10;
const LINK_DAYS = 30;
const DAY_MS = 86_400_000;
const RATE_BP = 500;
const BP = 10_000;

const messages = new Map<string, BillMessage[]>();

/** "98765 43210" → "919876543210"; null when it is not an Indian mobile. */
function toWhatsappNumber(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === LOCAL_DIGITS) return `${COUNTRY_CODE}${digits}`;
  return digits.length === LOCAL_DIGITS + COUNTRY_CODE.length && digits.startsWith(COUNTRY_CODE) ? digits : null;
}

function sampleEBill(): EBill {
  const item = ITEMS[0];
  if (!item) throw new Error("the mock catalog is empty");
  const totalMinor = item.priceMinor;
  const taxableMinor = Math.round((totalMinor * BP) / (BP + RATE_BP));
  const tax = totalMinor - taxableMinor;
  const half = Math.floor(tax / 2);
  const issued = "2026-04-02T10:30:00.000Z";
  return {
    store: { name: "Acme Inc", legalName: STORE_SETTINGS.legalName, gstin: STORE_SETTINGS.gstin, address: STORE_SETTINGS.address, phone: STORE_SETTINGS.phone },
    bill: {
      status: "final",
      invoiceNumber: "ACM/26-27/000001",
      placeOfSupply: "33",
      grossMinor: totalMinor,
      discountMinor: 0,
      taxableMinor,
      cgstMinor: half,
      sgstMinor: tax - half,
      igstMinor: 0,
      roundOffMinor: 0,
      totalMinor,
      currency: "INR",
      notes: "",
      cancelReason: null,
      createdAt: issued,
      finalizedAt: issued,
      lines: [
        {
          position: 1,
          description: `${item.styleName} · ${Object.values(item.axes).join(" / ")}`,
          hsnCode: item.hsnCode,
          qty: 1,
          unitPriceMinor: item.priceMinor,
          lineDiscountMinor: 0,
          billDiscountMinor: 0,
          rateBp: RATE_BP,
          totalMinor,
        },
      ],
      payments: [{ mode: "upi", amountMinor: totalMinor }],
      customer: { name: "Priya", phone: "******3210", gstin: null },
      salespersonName: null,
    },
    expiresAt: new Date(Date.now() + LINK_DAYS * DAY_MS).toISOString(),
  };
}

export const whatsappHandlers = [
  ...zone("public", "/e-bills/:token").map((p) =>
    http.get(p, ({ params }) => (params.token === MOCK_EBILL_TOKEN ? HttpResponse.json({ data: sampleEBill() }) : notFound("Bill"))),
  ),
  // Every bill's e-bill link is the one mock token (the API makes a fresh one each time)
  ...zone("account", "/bills/:id/link").map((p) =>
    http.post(p, () =>
      HttpResponse.json({ data: { url: `http://acme.localhost/b/${MOCK_EBILL_TOKEN}`, expiresAt: "2027-12-31T00:00:00.000Z" } }, { status: 201 }),
    ),
  ),
  ...zone("account", "/bills/:id/messages").map((p) => http.get(p, ({ params }) => HttpResponse.json({ data: messages.get(String(params.id)) ?? [] }))),
  ...zone("account", "/bills/:id/whatsapp").map((p) =>
    http.post(p, async ({ params, request }) => {
      const id = String(params.id);
      const bill = mockBill(id);
      if (!bill) return notFound("Bill");
      const body = (await request.json().catch(() => ({}))) as { phone?: string };
      const to = toWhatsappNumber(body.phone ?? bill.customer?.phone ?? "");
      if (!to) return invalid("Type the customer's 10-digit mobile number");
      const now = new Date().toISOString();
      const message: BillMessage = {
        id: `msg-${Date.now()}`,
        channel: "whatsapp",
        to,
        status: "sent",
        error: null,
        isAutomatic: false,
        createdAt: now,
        updatedAt: now,
      };
      messages.set(id, [message, ...(messages.get(id) ?? [])]);
      return HttpResponse.json({ data: message }, { status: 201 });
    }),
  ),
];
