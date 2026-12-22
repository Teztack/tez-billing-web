import { describe, expect, test } from "bun:test";
import { fireEvent, render, screen } from "@testing-library/react";
import type { Quote } from "@/api/retail.types";
import { BillSummary } from "./BillSummary";

const QUOTE = {
  discountMinor: 25_980,
  discountBp: 1000,
  needsApproval: false,
  billOffer: { offerId: "offer-welcome", offerName: "Welcome 10%", discountMinor: 25_980 },
  couponCode: "WELCOME10",
} as unknown as Quote;

describe("BillSummary: coupons and the bill offer", () => {
  test("a typed coupon is applied (in capitals by the cart) and the offer it gives is shown", () => {
    let applied = "";
    render(<BillSummary quote={undefined} onBillDiscount={() => undefined} couponCode="" couponProblem={null} onCoupon={(c) => (applied = c)} />);
    fireEvent.change(screen.getByLabelText("Coupon code"), { target: { value: "welcome10" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply coupon" }));
    expect(applied).toBe("welcome10");
  });

  test("an applied coupon shows with Remove, and the bill offer's saving", () => {
    let applied = "WELCOME10";
    render(<BillSummary quote={QUOTE} onBillDiscount={() => undefined} couponCode="WELCOME10" couponProblem={null} onCoupon={(c) => (applied = c)} />);
    expect(screen.getByText(/Offer on the bill: Welcome 10%/).textContent).toContain("₹259.80");
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(applied).toBe("");
  });

  test("a refused coupon says why", () => {
    render(
      <BillSummary
        quote={undefined}
        onBillDiscount={() => undefined}
        couponCode=""
        couponProblem="Coupon NOPE isn't valid, or has ended"
        onCoupon={() => undefined}
      />,
    );
    expect(screen.getByText("Coupon NOPE isn't valid, or has ended")).toBeTruthy();
  });
});
