import { describe, expect, test } from "bun:test";
import type { Gstr1 } from "@/api/admin/reports.api";
import { sectionTable } from "./gstr1-csv";
import { statementLines } from "./ProfitCard";

describe("profit and loss lines", () => {
  test("from sales down to net profit, expenses by category in between", () => {
    const lines = statementLines({
      salesMinor: 100_000,
      returnsMinor: 10_000,
      netSalesMinor: 90_000,
      costOfSalesMinor: 50_000,
      grossProfitMinor: 40_000,
      expensesMinor: 6_000,
      expensesByCategory: [{ category: "tea_snacks", amountMinor: 6_000 }],
      stockLossMinor: 1_000,
      netProfitMinor: 33_000,
    });
    expect(lines.map(([label, amount]) => [label, amount])).toEqual([
      ["Sales (before GST)", 100_000],
      ["Less returns", -10_000],
      ["Net sales", 90_000],
      ["Less cost of goods sold", -50_000],
      ["Gross profit", 40_000],
      ["Less Tea snacks", -6_000],
      ["Less stock written off", -1_000],
      ["Net profit", 33_000],
    ]);
  });
});

describe("GSTR-1 CSV", () => {
  const invoice = {
    invoiceNumber: "KRM/26-27/0001",
    date: "2026-12-18",
    customerName: "Anand Traders",
    customerGstin: "33AAACA9999B1Z2",
    placeOfSupply: "33",
    invoiceValueMinor: 21_000,
    rateBp: 500,
    taxableMinor: 20_000,
    igstMinor: 0,
    cgstMinor: 500,
    sgstMinor: 500,
  };
  const data: Gstr1 = { b2b: [invoice], b2cl: [], b2cs: [], creditNotes: [], hsn: [] };

  test("B2B rows start with the recipient's GSTIN and give rupees and rate as plain numbers", () => {
    const table = sectionTable(data, "b2b");
    expect(table.header.slice(0, 2)).toEqual(["GSTIN of recipient", "Receiver name"]);
    expect(table.rows[0]).toEqual(["33AAACA9999B1Z2", "Anand Traders", "KRM/26-27/0001", "2026-12-18", "210.00", "33", 5, "200.00", "0.00", "5.00", "5.00"]);
  });

  test("B2C large has no GSTIN columns", () => {
    expect(sectionTable(data, "b2cl").header[0]).toBe("Invoice number");
  });
});
