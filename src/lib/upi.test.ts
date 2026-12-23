import { describe, expect, test } from "bun:test";
import { upiPayLink } from "./upi";

describe("UPI pay link", () => {
  test("the amount in rupees with paise, the store and a note", () => {
    const link = upiPayLink({ upiId: "acme@okaxis", payeeName: "Acme Fashions", amountMinor: 129_950, note: "Bill ACM/26-27/000101" });
    expect(link.startsWith("upi://pay?")).toBe(true);
    const params = new URLSearchParams(link.slice("upi://pay?".length));
    expect(Object.fromEntries(params)).toEqual({ pa: "acme@okaxis", pn: "Acme Fashions", am: "1299.50", cu: "INR", tn: "Bill ACM/26-27/000101" });
  });
});
