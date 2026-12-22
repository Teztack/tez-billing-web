import { describe, expect, test } from "bun:test";
import { isScannedPage, linesFromPieces } from "./text-lines";

describe("a PDF's text pieces into lines", () => {
  test("pieces on one baseline make a line, left to right; lines top to bottom; columns keep a gap", () => {
    const pieces = [
      { text: "450.00", x: 300, y: 700, width: 30 },
      { text: "Cotton Kurta", x: 40, y: 701, width: 60 },
      { text: "6211", x: 200, y: 699, width: 20 },
      { text: "TAX INVOICE", x: 40, y: 760, width: 80 },
      { text: " ", x: 0, y: 500, width: 2 },
    ];
    expect(linesFromPieces(pieces)).toEqual(["TAX INVOICE", "Cotton Kurta  6211  450.00"]);
  });

  test("a page with almost no text is a scan, read with OCR", () => {
    expect(isScannedPage(["Page 1"])).toBe(true);
    expect(isScannedPage(["Invoice No: TK/2026/0457 Date: 05/12/2026"])).toBe(false);
  });
});
