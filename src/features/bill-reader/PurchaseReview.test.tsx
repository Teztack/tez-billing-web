import { describe, expect, test } from "bun:test";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { PurchaseInput, Supplier } from "@/api/admin/purchases.api";
import { server } from "@/tests/msw";
import { renderWithQuery } from "@/tests/render";
import type { PurchaseDraft } from "./drafts";
import { PurchaseReview } from "./PurchaseReview";

const SUPPLIER = { id: "sup-1", name: "Tiruppur Knits", gstin: "33AAACT1234A1Z5" } as Supplier;

const DRAFT: PurchaseDraft = {
  supplierId: "sup-1",
  invoiceNumber: "TK/2026/0457",
  date: "2026-12-05",
  readTotalMinor: 945_000,
  lines: [
    { key: "l1", description: "Cotton Kurta M", hsnCode: "6211", qty: "10", rate: "450", gstBp: 500, item: null, isConsistent: true },
    { key: "l2", description: "Cotton Kurta XL", hsnCode: "6211", qty: "8", rate: "45", gstBp: 500, item: null, isConsistent: false },
  ],
};

describe("checking a read supplier bill", () => {
  test("items are suggested from the catalog, odd lines are flagged, and saving makes the purchase", async () => {
    let sent: PurchaseInput | null = null;
    let saved = "";
    server.use(
      http.post("*/api/:slug/admin/purchases", async ({ request }) => {
        sent = (await request.json()) as PurchaseInput;
        return HttpResponse.json({ data: { id: "pur-9", number: "PUR/26-27/0009" } }, { status: 201 });
      }),
    );
    renderWithQuery(<PurchaseReview slug="acme" initial={DRAFT} suppliers={[SUPPLIER]} fileName="bill.jpg" onSaved={(n) => (saved = n)} />);
    expect(screen.getByText("Check the numbers")).toBeTruthy();
    // The mock catalog's kurta is suggested for both lines
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Change" })).toHaveLength(2));
    fireEvent.change(screen.getByLabelText("Rate of Cotton Kurta XL"), { target: { value: "450" } });
    fireEvent.click(screen.getByRole("button", { name: "Save purchase" }));
    await waitFor(() => expect(saved).toBe("PUR/26-27/0009"));
    expect(sent).toEqual(
      expect.objectContaining({
        supplierId: "sup-1",
        supplierInvoiceNumber: "TK/2026/0457",
        lines: [expect.objectContaining({ qty: 10, unitCostMinor: 45_000, rateBp: 500 }), expect.objectContaining({ qty: 8, unitCostMinor: 45_000 })],
      }),
    );
  });

  test("a line not matched to an item stops the save, and says which", async () => {
    server.use(http.get("*/api/:slug/account/catalog/search", () => HttpResponse.json({ data: [] })));
    renderWithQuery(<PurchaseReview slug="acme" initial={DRAFT} suppliers={[SUPPLIER]} fileName="bill.jpg" onSaved={() => undefined} />);
    fireEvent.click(screen.getByRole("button", { name: "Save purchase" }));
    await waitFor(() => expect(screen.getByText("Line 1 (Cotton Kurta M): choose the item it is")).toBeTruthy());
  });
});
