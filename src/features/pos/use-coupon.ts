"use client";

import { useEffect, useState, type Dispatch } from "react";
import { ApiError } from "@/lib/api-client";
import type { CartAction } from "./cart-state";

/*
  A coupon at the counter (ADR-0010). The quote checks it: a code that isn't valid (or has run out) comes
  back as "coupon_invalid" — the counter says why, drops the code and prices the bill without it, so the
  preview never disappears over a typo.
*/

export interface CouponState {
  problem: string | null;
  apply: (code: string) => void;
}

export const isCouponError = (error: Error | null): boolean => error instanceof ApiError && error.code === "coupon_invalid";

export function useCoupon(quoteError: Error | null, couponCode: string, dispatch: Dispatch<CartAction>): CouponState {
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    if (couponCode && isCouponError(quoteError)) {
      setProblem(quoteError?.message ?? "That coupon isn't valid");
      dispatch({ type: "coupon", code: "" });
    }
  }, [quoteError, couponCode, dispatch]);
  return {
    problem,
    apply: (code: string) => {
      setProblem(null);
      dispatch({ type: "coupon", code });
    },
  };
}
