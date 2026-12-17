"use client";

import { useEffect, useState } from "react";
import type { Payment, PaymentMode } from "@/api/retail.types";
import { parseRupees, rupeesText } from "@/lib/retail";
import { settle } from "./cart-state";

/*
  The amounts typed against each payment mode, and whether the bill can be
  saved. Lives in the screen (not the payment card) so the header's
  "Save & print" and the card agree. Amounts reset when the total changes.
*/

export const PAYMENT_MODES: Array<{ mode: PaymentMode; label: string }> = [
  { mode: "cash", label: "Cash" },
  { mode: "upi", label: "UPI" },
  { mode: "card", label: "Card" },
  { mode: "wallet", label: "Wallet" },
  { mode: "credit", label: "Credit (udhar)" },
];

const MIN_PIN_LENGTH = 4;
const NO_AMOUNTS: Record<PaymentMode, string> = { cash: "", upi: "", card: "", wallet: "", credit: "" };

export interface PaymentRules {
  totalMinor: number;
  needsApproval: boolean;
  hasCustomer: boolean;
}

export function usePaymentEntry({ totalMinor, needsApproval, hasCustomer }: PaymentRules) {
  const [amounts, setAmounts] = useState(NO_AMOUNTS);
  const [pin, setPin] = useState("");
  useEffect(() => setAmounts(NO_AMOUNTS), [totalMinor]);

  const entered: Payment[] = PAYMENT_MODES.map(({ mode }) => ({ mode, amountMinor: parseRupees(amounts[mode]) ?? 0 }));
  const { payments, remainingMinor } = settle(totalMinor, entered);
  const isCreditWithoutCustomer = payments.some((p) => p.mode === "credit") && !hasCustomer;
  const isApproved = !needsApproval || pin.length >= MIN_PIN_LENGTH;
  const canSave = totalMinor > 0 && remainingMinor === 0 && !isCreditWithoutCustomer && isApproved;

  return {
    amounts,
    pin,
    payments,
    remainingMinor,
    isCreditWithoutCustomer,
    canSave,
    setPin,
    setAmount: (mode: PaymentMode, text: string) => setAmounts((a) => ({ ...a, [mode]: text })),
    fill: (mode: PaymentMode) => setAmounts((a) => ({ ...a, [mode]: rupeesText((parseRupees(a[mode]) ?? 0) + remainingMinor) })),
    reset: () => {
      setAmounts(NO_AMOUNTS);
      setPin("");
    },
  };
}

export type PaymentEntry = ReturnType<typeof usePaymentEntry>;
