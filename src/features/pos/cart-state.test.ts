import { describe, expect, test } from "bun:test";
import type { LookupItem } from "@/api/retail.types";
import { cartLines, cartReducer, EMPTY_CART, settle } from "./cart-state";

const item = (id: string): LookupItem => ({
  id,
  styleId: "s1",
  sku: `SKU-${id}`,
  barcode: `200000000000${id}`,
  axes: { size: "M" },
  mrpMinor: 149_900,
  priceMinor: 129_900,
  styleCode: "KRT",
  styleName: "Kurta",
  hsnCode: "6211",
  attributes: {},
  currency: "INR",
});

describe("cart", () => {
  test("scanning the same item twice adds to its line", () => {
    const once = cartReducer(EMPTY_CART, { type: "add", item: item("1") });
    const twice = cartReducer(once, { type: "add", item: item("1") });
    expect(twice.items).toHaveLength(1);
    expect(twice.items[0]?.qty).toBe(2);
  });

  test("quantity 0 removes the line; quantities are whole", () => {
    const state = cartReducer(EMPTY_CART, { type: "add", item: item("1") });
    expect(cartReducer(state, { type: "setQty", variantId: "1", qty: 0 }).items).toHaveLength(0);
    expect(cartReducer(state, { type: "setQty", variantId: "1", qty: 2.7 }).items[0]?.qty).toBe(2);
  });

  test("line discounts travel to the API; clear empties everything", () => {
    let state = cartReducer(EMPTY_CART, { type: "add", item: item("1") });
    state = cartReducer(state, { type: "lineDiscount", variantId: "1", discount: { kind: "percent", value: 1000 } });
    expect(cartLines(state)).toEqual([{ variantId: "1", qty: 1, discount: { kind: "percent", value: 1000 } }]);
    expect(cartReducer(state, { type: "clear" })).toEqual(EMPTY_CART);
  });
});

describe("settling payments", () => {
  test("what is left to pay after split payments", () => {
    const { payments, remainingMinor } = settle(259_800, [
      { mode: "upi", amountMinor: 200_000 },
      { mode: "card", amountMinor: 0 },
    ]);
    expect(payments).toHaveLength(1);
    expect(remainingMinor).toBe(59_800);
  });
});
