import { describe, expect, test } from "bun:test";
import type { Bill } from "@/api/retail.types";
import { cartReducer, EMPTY_CART } from "./cart-state";
import { gstinError } from "./CustomerPanel";
import { duplicateOf } from "./HeldBills";

/* The counter's B2B GSTIN, salesperson and "Duplicate bill" rules. */

describe("counter details", () => {
  test("a GSTIN is upper-cased, and only a 15-character one passes", () => {
    const cart = cartReducer(EMPTY_CART, { type: "gstin", gstin: "33aaacb1234c1z5" });
    expect(cart.customerGstin).toBe("33AAACB1234C1Z5");
    expect(gstinError(cart.customerGstin)).toBeUndefined();
    expect(gstinError("")).toBeUndefined();
    expect(gstinError("33AAAC")).toBeDefined();
    expect(gstinError("XXAAACB1234C1Z5")).toBeDefined();
  });

  test("the salesperson can be set and cleared back to the cashier", () => {
    const set = cartReducer(EMPTY_CART, { type: "salesperson", userId: "u-ravi" });
    expect(set.salespersonUserId).toBe("u-ravi");
    expect(cartReducer(set, { type: "salesperson", userId: undefined }).salespersonUserId).toBeUndefined();
  });

  test("a duplicate copies the bill's customer and points back at it, as a new bill", () => {
    const bill = {
      id: "b-7",
      status: "final",
      notes: "Gift wrap",
      salespersonUserId: "u-ravi",
      billDiscountKind: null,
      billDiscountValue: null,
      currency: "INR",
      customer: { id: "c-1", phone: "9876543210", name: "Priya", email: null, gstin: "33AAACB1234C1Z5", stateCode: "33", creditDueMinor: 0 },
      lines: [
        {
          variantId: "v-1",
          sku: "KRT-M",
          axes: {},
          mrpMinor: 1,
          unitPriceMinor: 1,
          description: "Kurta · M",
          hsnCode: "6211",
          qty: 2,
          discountKind: null,
          discountValue: null,
        },
      ],
    } as unknown as Bill;
    const cart = duplicateOf(bill);
    expect(cart.sourceBillId).toBe("b-7");
    expect(cart.heldBillId).toBeUndefined();
    expect(cart.customerGstin).toBe("33AAACB1234C1Z5");
    expect(cart.salespersonUserId).toBe("u-ravi");
    expect(cart.items[0]?.qty).toBe(2);
  });
});
