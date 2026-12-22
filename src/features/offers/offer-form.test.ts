import { describe, expect, test } from "bun:test";
import type { Offer } from "@/api/admin/offers.api";
import { emptyOfferForm, formOf, ruleText, targetText, toOfferInput, type OfferForm } from "./offer-form";

const form = (patch: Partial<OfferForm>): OfferForm => ({ ...emptyOfferForm("2026-12-22"), name: "Test", ...patch });

describe("the offer form", () => {
  test("20% off kurtas", () => {
    expect(toOfferInput(form({ amount: "20", appliesTo: "category", appliesValue: " Kurta " }))).toEqual({
      value: {
        name: "Test",
        rule: { kind: "item_discount", discount: { kind: "percent", value: 2000 } },
        target: { attribute: { key: "category", value: "Kurta" } },
        couponCode: null,
        maxUses: null,
        startsOn: "2026-12-22",
        endsOn: null,
      },
    });
  });

  test("buy 2 get 1 free, a bundle, and spend-and-save with a coupon", () => {
    expect(toOfferInput(form({ kind: "buy_x_get_y" }))).toEqual(
      expect.objectContaining({ value: expect.objectContaining({ rule: { kind: "buy_x_get_y", buyQty: 2, getQty: 1, getPercentBp: 10_000 } }) }),
    );
    expect(toOfferInput(form({ kind: "bundle", bundlePrice: "2,499" }))).toEqual(
      expect.objectContaining({ value: expect.objectContaining({ rule: { kind: "bundle", qty: 3, priceMinor: 249_900 } }) }),
    );
    const bill = toOfferInput(form({ kind: "bill_discount", minSpend: "3000", isPercent: false, amount: "300", couponCode: "diwali10", maxUses: "50" }));
    expect(bill).toEqual(
      expect.objectContaining({
        value: expect.objectContaining({
          rule: { kind: "bill_discount", minSpendMinor: 300_000, discount: { kind: "flat", value: 30_000 }, maxDiscountMinor: null },
          target: null,
          couponCode: "DIWALI10",
          maxUses: 50,
        }),
      }),
    );
  });

  test("says what is missing", () => {
    expect(toOfferInput(form({ name: " " }))).toEqual({ error: "Give the offer a name customers will recognise" });
    expect(toOfferInput(form({ amount: "" }))).toEqual({ error: "Enter a percent from 1 to 100" });
    expect(toOfferInput(form({ amount: "10", appliesTo: "brand" }))).toEqual({ error: "Enter the brand the offer is for" });
    expect(toOfferInput(form({ amount: "10", endsOn: "2026-12-01" }))).toEqual({ error: "The offer ends before it starts" });
    expect(toOfferInput(form({ amount: "10", couponCode: "x!" }))).toEqual({ error: "A coupon code is 3–30 letters, digits or dashes" });
  });

  test("offers in words, and back into the form to edit", () => {
    expect(ruleText({ kind: "item_discount", discount: { kind: "flat", value: 15_000 } })).toBe("₹150.00 off each");
    expect(ruleText({ kind: "buy_x_get_y", buyQty: 1, getQty: 1, getPercentBp: 5000 })).toBe("Buy 1 get 1 at 50% off");
    expect(ruleText({ kind: "bill_discount", minSpendMinor: 300_000, discount: { kind: "percent", value: 1000 }, maxDiscountMinor: 50_000 })).toBe(
      "Spend ₹3,000.00, get 10% off the bill (up to ₹500.00)",
    );
    const offer = {
      id: "o1",
      name: "Brand week",
      rule: { kind: "item_discount", discount: { kind: "flat", value: 15_000 } },
      target: { attribute: { key: "brand", value: "Tez" } },
      couponCode: null,
      maxUses: null,
      uses: 0,
      startsOn: "2026-12-01",
      endsOn: null,
      isArchived: false,
      createdAt: "",
    } as Offer;
    expect(targetText(offer)).toBe("Brand: Tez");
    expect(toOfferInput(formOf(offer))).toEqual(expect.objectContaining({ value: expect.objectContaining({ rule: offer.rule, target: offer.target }) }));
  });
});
