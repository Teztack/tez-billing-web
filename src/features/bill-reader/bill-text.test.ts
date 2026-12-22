import { describe, expect, test } from "bun:test";
import { findDate, readBill, readItemLine, readPriceList } from "./bill-text";

/* What free OCR gives back from a typical Tiruppur supplier's GST invoice (spacing and all). */
const SUPPLIER_BILL = `
TIRUPPUR KNITS PVT LTD
12, Kumaran Road, Tiruppur - 641601   Ph: 0421 2345678
GSTIN: 33AAACT1234A1Z5
TAX INVOICE
Invoice No: TK/2026/0457          Date: 05/12/2026
Buyer: Acme Fashions   GSTIN 33AAACB1234C1Z5
S.No  Description            HSN    Qty   Rate     GST   Amount
1  Cotton Kurta M Navy        6211   10    450.00   5%    4,500.00
2  Cotton Kurta L Navy        6211   12    450.00   5%    5,400.00
3  Linen Shirt White L        6205   5     1,250.00 12%   6,250.00
Sub Total                                                 16,150.00
CGST                                                         428.75
SGST                                                         428.75
Grand Total                                               17,007.50
Amount in words: Rupees Seventeen Thousand Seven Only
`.split("\n");

describe("reading a supplier's bill", () => {
  test("the header: GSTINs, invoice number, date and the grand total", () => {
    const bill = readBill(SUPPLIER_BILL);
    expect(bill.gstins).toEqual(["33AAACT1234A1Z5", "33AAACB1234C1Z5"]);
    expect(bill.invoiceNumber).toBe("TK/2026/0457");
    expect(bill.date).toBe("2026-12-05");
    expect(bill.totalMinor).toBe(1_700_750);
  });

  test("every item line, and nothing that isn't one", () => {
    const { lines } = readBill(SUPPLIER_BILL);
    expect(lines.map((l) => l.description)).toEqual(["Cotton Kurta M Navy", "Cotton Kurta L Navy", "Linen Shirt White L"]);
    expect(lines[0]).toEqual({
      description: "Cotton Kurta M Navy",
      hsnCode: "6211",
      gstBp: 500,
      qty: 10,
      rateMinor: 45_000,
      amountMinor: 450_000,
      isConsistent: true,
    });
    expect(lines[2]).toEqual(expect.objectContaining({ hsnCode: "6205", gstBp: 1200, qty: 5, rateMinor: 125_000, isConsistent: true }));
  });

  test("a line whose numbers don't multiply out is flagged, with a best guess", () => {
    // OCR misread 450 as 45O → "45": the amount no longer fits
    const line = readItemLine("4  Cotton Kurta XL  6211  8  45  3,600.00");
    expect(line).toEqual(expect.objectContaining({ qty: 8, rateMinor: 4500, isConsistent: false }));
  });

  test("dates written other ways", () => {
    expect(findDate("Dated 5-12-26")).toBe("2026-12-05");
    expect(findDate("Date: 05 Dec 2026")).toBe("2026-12-05");
    expect(findDate("no date here")).toBeNull();
  });
});

describe("reading a price list", () => {
  test("names with HSN, MRP (the highest price) and the selling price (the last)", () => {
    const list = readPriceList([
      "PRICE LIST — DECEMBER",
      "Item            HSN    MRP     Rate",
      "Silk Saree Red   5007   4,999   3,999",
      "Cotton Dupatta   6214   599",
      "Total items 2",
    ]);
    expect(list).toEqual([
      { name: "Silk Saree Red", hsnCode: "5007", mrpMinor: 499_900, priceMinor: 399_900 },
      { name: "Cotton Dupatta", hsnCode: "6214", mrpMinor: 59_900, priceMinor: 59_900 },
    ]);
  });
});
