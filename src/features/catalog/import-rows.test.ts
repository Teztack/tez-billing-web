import { describe, expect, test } from "bun:test";
import type { AttributeDefinition } from "@/api/retail.types";
import { rowsFromCsv, templateHeader } from "./import-rows";

const def = (key: string, label: string, isAxis = false, sortOrder = 0) =>
  ({
    id: key,
    key,
    label,
    type: "text",
    level: isAxis ? "variant" : "style",
    isAxis,
    isRequired: false,
    options: [],
    domain: "clothing",
    sortOrder,
  }) as AttributeDefinition;
const defs = [def("category", "Category"), def("brand", "Brand", false, 1), def("size", "Size", true), def("color", "Color", true, 1)];

describe("reading the spreadsheet", () => {
  test("columns are found by name in any order; attributes go to style or sizes/colours; rupees become paise", () => {
    const table = [
      ["Style Code", "Item name", "HSN", "Size", "Colour", "Category", "MRP", "Selling price", "Cost price", "Opening stock"],
      ["LS1", "Linen shirt", "6205", "M", "White", "Shirts", "1,299", "999", "550.50", "4"],
    ];
    const { rows, sourceRows, problems } = rowsFromCsv(table, defs);
    expect(problems).toEqual([]);
    expect(sourceRows).toEqual([2]);
    expect(rows[0]).toEqual({
      code: "LS1",
      name: "Linen shirt",
      hsnCode: "6205",
      attributes: { category: "Shirts" },
      axes: { size: "M", color: "White" },
      mrpMinor: 129_900,
      priceMinor: 99_900,
      costMinor: 55_050,
      openingQty: 4,
    });
  });

  test("bad numbers are reported with the spreadsheet row and the row is not sent", () => {
    const table = [
      ["Code", "Name", "HSN", "MRP", "Price", "Qty"],
      ["A", "Ok", "6205", "100", "90", "1"],
      ["B", "Bad", "6205", "abc", "90", "two"],
    ];
    const { rows, sourceRows, problems } = rowsFromCsv(table, defs);
    expect(rows.map((r) => r.code)).toEqual(["A"]);
    expect(sourceRows).toEqual([2]);
    expect(problems).toEqual([
      { row: 3, message: "MRP “abc” is not an amount" },
      { row: 3, message: "Quantity “two” is not a whole number" },
    ]);
  });

  test("missing required columns stop the import at the header", () => {
    expect(rowsFromCsv([["Code", "Name"]], defs).problems).toEqual([{ row: 1, message: "Missing columns: hsnCode, mrp, price" }]);
  });

  test("the template lists style attributes before sizes/colours", () => {
    expect(templateHeader(defs)).toEqual(["Code", "Name", "HSN", "Category", "Brand", "Size", "Color", "MRP", "Price", "Cost", "Barcode", "Qty"]);
  });
});
