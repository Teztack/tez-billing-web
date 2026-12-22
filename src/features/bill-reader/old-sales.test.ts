import { describe, expect, test } from "bun:test";
import { findMobile, findName, oldBillDraft, readDuesRegister, toDueInputs, toImportBill } from "./old-sales";

const OLD_BILL = `
SRI MURUGAN TEXTILES
Bill No: 2045        Date: 10/02/2025
Customer: Priya Kumar   Ph: 98765 43210
Silk Saree Red       5007   1   2,100.00   5%   2,100.00
Blouse Piece         5007   2   150.00     5%   300.00
Total                                           2,400.00
`.split("\n");

describe("an old sale bill", () => {
  test("number, date, customer and lines read for review", () => {
    const draft = oldBillDraft(OLD_BILL, "2026-12-22");
    expect(draft).toEqual(
      expect.objectContaining({ invoiceNumber: "2045", date: "2025-02-10", customerPhone: "9876543210", customerName: "Priya Kumar", total: "2400" }),
    );
    expect(draft.lines.map((l) => [l.description, l.hsnCode, l.qty, l.rate, l.amount])).toEqual([
      ["Silk Saree Red", "5007", "1", "2100", "2100"],
      ["Blouse Piece", "5007", "2", "150", "300"],
    ]);
  });

  test("checked into what the API takes, and what is missing is said", () => {
    const draft = oldBillDraft(OLD_BILL, "2026-12-22");
    expect(toImportBill(draft)).toEqual({
      value: {
        invoiceNumber: "2045",
        date: "2025-02-10",
        customer: { phone: "9876543210", name: "Priya Kumar" },
        lines: [
          { description: "Silk Saree Red", hsnCode: "5007", qty: 1, unitPriceMinor: 210_000, rateBp: 500, totalMinor: 210_000 },
          { description: "Blouse Piece", hsnCode: "5007", qty: 2, unitPriceMinor: 15_000, rateBp: 500, totalMinor: 30_000 },
        ],
        totalMinor: 240_000,
      },
    });
    expect(toImportBill({ ...draft, invoiceNumber: "" })).toEqual({ error: "Enter the bill's number" });
    expect(toImportBill({ ...draft, lines: draft.lines.map((l) => ({ ...l, hsnCode: "" })) })).toEqual({
      error: "Line 1 (Silk Saree Red): the HSN code is 4 to 8 digits",
    });
  });

  test("mobile numbers and names written different ways", () => {
    expect(findMobile("Mob +91 98765-43210")).toBe("9876543210");
    expect(findMobile("Ph 0421 234567")).toBeNull();
    expect(findName("To: M Raja Mobile 9876543210")).toBe("M Raja");
  });
});

describe("a dues register", () => {
  test("each line with a mobile and an amount: who owes what", () => {
    const rows = readDuesRegister(["UDHAR LIST", "1. Priya Kumar   98765 43210   2,400", "2) Ravi S, 9443012345, 850.50", "Total 3,250.50"]);
    expect(rows.map((r) => [r.name, r.phone, r.due])).toEqual([
      ["Priya Kumar", "9876543210", "2400"],
      ["Ravi S", "9443012345", "850.5"],
    ]);
    expect(toDueInputs(rows)).toEqual({
      value: [
        { phone: "9876543210", name: "Priya Kumar", openingBalanceMinor: 240_000 },
        { phone: "9443012345", name: "Ravi S", openingBalanceMinor: 85_050 },
      ],
    });
  });
});
