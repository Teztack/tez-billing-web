import { describe, expect, test } from "bun:test";
import { checkSymbol, code128Widths, patternAt, patternCount, symbolsFor } from "./code128";

const sum = (widths: readonly number[]) => widths.reduce((a, w) => a + w, 0);
const MODULES_PER_SYMBOL = 11;
const STOP_MODULES = 13;

describe("pattern table", () => {
  test("107 symbols; each is 11 modules wide, the stop 13", () => {
    expect(patternCount()).toBe(107);
    for (let i = 0; i < 106; i++) expect(sum([...patternAt(i)].map(Number))).toBe(MODULES_PER_SYMBOL);
    expect(sum([...patternAt(106)].map(Number))).toBe(STOP_MODULES);
  });

  test("no two symbols share a pattern", () => {
    const all = Array.from({ length: 107 }, (_, i) => patternAt(i));
    expect(new Set(all).size).toBe(107);
  });
});

describe("encoding", () => {
  test("text uses set B: “A” is start B, 33, check 34", () => {
    const symbols = symbolsFor("A");
    expect(symbols).toEqual([104, 33]);
    expect(checkSymbol(symbols)).toBe(34);
  });

  test("an even number of digits uses set C, two digits per symbol", () => {
    expect(symbolsFor("123456")).toEqual([105, 12, 34, 56]);
    // 105 + 12×1 + 34×2 + 56×3 = 353 → 353 mod 103 = 44
    expect(checkSymbol([105, 12, 34, 56])).toBe(44);
  });

  test("an odd number of digits falls back to set B", () => {
    expect(symbolsFor("123")[0]).toBe(104);
  });

  test("the full barcode: start + data + check + stop, starting with a bar", () => {
    const widths = code128Widths("8901234567890");
    // set B: start + 13 data + check = 15 symbols of 11, plus the 13-module stop
    expect(sum(widths)).toBe(15 * MODULES_PER_SYMBOL + STOP_MODULES);
    expect(widths.length % 2).toBe(1);
  });

  test("refuses characters a label scanner cannot read", () => {
    expect(() => symbolsFor("ä")).toThrow(RangeError);
  });
});
