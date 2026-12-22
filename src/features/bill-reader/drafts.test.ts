import { describe, expect, test } from "bun:test";
import type { Supplier } from "@/api/admin/purchases.api";
import type { LookupItem } from "@/api/retail.types";
import type { ReadBill } from "./bill-text";
import { draftValueMinor, priceDraft, purchaseDraft, suggestCode, supplierFor, toImportRows, toPurchaseInput } from "./drafts";

const READ: ReadBill = {
  gstins: ["33AAACB1234C1Z5", "33AAACT1234A1Z5"],
  invoiceNumber: "TK/2026/0457",
  date: "2026-12-05",
  totalMinor: 1_039_500,
  lines: [
    { description: "Cotton Kurta M", hsnCode: "6211", gstBp: 500, qty: 10, rateMinor: 45_000, amountMinor: 450_000, isConsistent: true },
    { description: "Cotton Kurta L", hsnCode: null, gstBp: 700, qty: 12, rateMinor: 45_000, amountMinor: 540_000, isConsistent: false },
  ],
};
const TIRUPPUR = { id: "sup-1", name: "Tiruppur Knits", gstin: "33AAACT1234A1Z5" } as Supplier;
const STORE_GSTIN = "33AAACB1234C1Z5";
const KURTA = { id: "v-1", styleName: "Cotton Kurta" } as LookupItem;

describe("a read bill as a draft purchase", () => {
  test("the supplier is found by GSTIN (not the store's own), and the lines keep what was read", () => {
    expect(supplierFor(READ.gstins, [TIRUPPUR], STORE_GSTIN)?.id).toBe("sup-1");
    const draft = purchaseDraft(READ, { suppliers: [TIRUPPUR], storeGstin: STORE_GSTIN, today: "2026-12-22" });
    expect(draft).toEqual(expect.objectContaining({ supplierId: "sup-1", invoiceNumber: "TK/2026/0457", date: "2026-12-05" }));
    expect(draft.lines[0]).toEqual(expect.objectContaining({ qty: "10", rate: "450", gstBp: 500, hsnCode: "6211" }));
    // 7% isn't a GST rate: the usual clothing rate is offered instead
    expect(draft.lines[1]?.gstBp).toBe(500);
    expect(draftValueMinor(draft)).toBe(990_000);
  });

  test("every line must be matched to an item before it is saved", () => {
    const draft = purchaseDraft(READ, { suppliers: [TIRUPPUR], storeGstin: STORE_GSTIN, today: "2026-12-22" });
    expect(toPurchaseInput(draft)).toEqual({ error: "Line 1 (Cotton Kurta M): choose the item it is" });
    const matched = { ...draft, lines: draft.lines.map((l) => ({ ...l, item: KURTA })) };
    expect(toPurchaseInput(matched)).toEqual({
      value: {
        supplierId: "sup-1",
        supplierInvoiceNumber: "TK/2026/0457",
        supplierInvoiceDate: "2026-12-05",
        lines: [
          { variantId: "v-1", qty: 10, unitCostMinor: 45_000, rateBp: 500 },
          { variantId: "v-1", qty: 12, unitCostMinor: 45_000, rateBp: 500 },
        ],
      },
    });
    expect(toPurchaseInput({ ...matched, supplierId: "" })).toEqual({ error: "Choose the supplier" });
  });
});

describe("a read price list as catalog rows", () => {
  test("codes are suggested from the name; rows are checked before import", () => {
    expect(suggestCode("Silk Saree Red", 4)).toBe("SSR-004");
    const rows = priceDraft([{ name: "Silk Saree Red", hsnCode: "5007", mrpMinor: 499_900, priceMinor: 399_900 }]);
    expect(toImportRows(rows)).toEqual({
      value: [{ code: "SSR-001", name: "Silk Saree Red", hsnCode: "5007", attributes: {}, axes: {}, mrpMinor: 499_900, priceMinor: 399_900 }],
    });
    expect(toImportRows([{ ...(rows[0] as (typeof rows)[number]), hsnCode: "" }])).toEqual({ error: "Row 1 (Silk Saree Red): the HSN code is 4 to 8 digits" });
  });
});
