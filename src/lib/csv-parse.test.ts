import { describe, expect, test } from "bun:test";
import { parseCsv, toCsv } from "./csv";

describe("reading CSV", () => {
  test("plain rows, Windows line ends, a blank line and a trailing line end", () => {
    expect(parseCsv("code,name\r\nKRT,Kurta\r\n\r\nJNS,Jeans\r\n")).toEqual([
      ["code", "name"],
      ["KRT", "Kurta"],
      ["JNS", "Jeans"],
    ]);
  });

  test("quoted fields keep commas, quotes and line breaks", () => {
    expect(parseCsv('name,notes\n"Shirt, linen","Says ""hi""\nsecond line"')).toEqual([
      ["name", "notes"],
      ["Shirt, linen", 'Says "hi"\nsecond line'],
    ]);
  });

  test("Excel's byte-order mark is ignored", () => {
    expect(parseCsv(`${String.fromCharCode(0xfeff)}code\nA`)).toEqual([["code"], ["A"]]);
  });

  test("what toCsv writes, parseCsv reads back", () => {
    const rows = [["a,b", 'q"q', "plain"]];
    expect(parseCsv(toCsv(["x", "y", "z"], rows))).toEqual([["x", "y", "z"], ...rows]);
  });
});
