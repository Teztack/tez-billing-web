import { describe, expect, test } from "bun:test";
import { EMPTY_STYLE, toNewStyle } from "./new-style-form";

const filled = {
  ...EMPTY_STYLE,
  code: "KRT-1",
  name: "Kurta",
  mrp: "1,499",
  price: "1299",
  cost: "700",
  attributes: { category: "Kurta", brand: " " },
  grid: { size: ["M", "L"], color: [] },
};

describe("new style form", () => {
  test("a filled form becomes the API body, in paise, without empty values", () => {
    const { style, problems } = toNewStyle(filled);
    expect(problems).toEqual([]);
    expect(style).toEqual({
      code: "KRT-1",
      name: "Kurta",
      hsnCode: "6211",
      attributes: { category: "Kurta" },
      grid: { size: ["M", "L"] },
      mrpMinor: 149_900,
      priceMinor: 129_900,
      costMinor: 70_000,
    });
  });

  test("every problem is listed", () => {
    const { style, problems } = toNewStyle({ ...EMPTY_STYLE, hsnCode: "12", mrp: "abc", price: "" });
    expect(style).toBeUndefined();
    expect(problems).toHaveLength(5);
  });

  test("price above MRP is caught before sending", () => {
    expect(toNewStyle({ ...filled, price: "2000" }).problems).toContain("Selling price can't be above MRP");
  });
});
