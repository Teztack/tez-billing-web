import { describe, expect, test } from "bun:test";
import type { LookupItem } from "@/api/retail.types";
import { addItem, AUTO_RATE, preview, problemsOf, toPurchaseInput, type EntryHeader, type EntryLine } from "./purchase-entry-state";

const item = { id: "v1", styleName: "Cotton Kurta", axes: { size: "M" }, sku: "KRT-M", priceMinor: 129_900 } as unknown as LookupItem;

const header: EntryHeader = {
  supplierId: "s1",
  invoiceNumber: "TK/101",
  invoiceDate: "2026-12-18",
  otherCharges: "",
  paid: "",
  payMode: "bank",
  payReference: "",
  notes: "",
};

const line = (patch: Partial<EntryLine>): EntryLine => ({ ...addItem([], item)[0], ...patch }) as EntryLine;

describe("adding items", () => {
  test("a new item starts at 1 with the rate on Auto; scanning it again adds one", () => {
    const once = addItem([], item);
    expect(once[0]).toEqual(expect.objectContaining({ qty: "1", rate: AUTO_RATE, name: "Cotton Kurta", variant: "M" }));
    expect(addItem(once, item)[0]?.qty).toBe("2");
  });
});

describe("preview", () => {
  test("with every rate given: GST and a total rounded to the rupee", () => {
    const p = preview([line({ qty: "10", cost: "450.50", rate: "500" })], "40");
    expect(p.taxableMinor).toBe(450_500);
    expect(p.gstMinor).toBe(22_525);
    expect(p.totalMinor).toBe(477_000);
    expect(p.pieces).toBe(10);
  });

  test("with a rate on Auto the GST is left to the server", () => {
    expect(preview([line({ qty: "2", cost: "100" })], "").gstMinor).toBeNull();
  });
});

describe("checking and sending", () => {
  test("lists what is missing", () => {
    const found = problemsOf({ ...header, supplierId: "", invoiceNumber: " " }, [line({ qty: "0", cost: "" })]);
    expect(found).toEqual([
      "Choose the supplier.",
      "Type the supplier's invoice number.",
      "Quantity for Cotton Kurta M.",
      "Cost per piece for Cotton Kurta M.",
    ]);
  });

  test("the request carries paise, the rate only when chosen, and the payment only when made", () => {
    const input = toPurchaseInput({ ...header, paid: "1000", otherCharges: "50" }, [line({ qty: "3", cost: "200", rate: "1200", price: "499" })]);
    expect(input.lines).toEqual([{ variantId: "v1", qty: 3, unitCostMinor: 20_000, rateBp: 1200, priceMinor: 49_900 }]);
    expect(input.otherChargesMinor).toBe(5_000);
    expect(input.payment).toEqual({ amountMinor: 100_000, mode: "bank", reference: undefined });
    expect(toPurchaseInput(header, [line({ qty: "1", cost: "10" })]).payment).toBeUndefined();
  });
});
