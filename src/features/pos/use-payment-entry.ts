"use client";

import { useEffect, useState } from "react";
import type { Payment } from "@/api/retail.types";
import { parseRupees, rupeesText } from "@/lib/retail";
import { settle } from "./cart-state";

/*
  The amounts typed against each payment mode, a credit note applied for an
  exchange, and whether the bill can be saved. Lives in the screen (not the
  payment card) so the header's "Save & print" and the card agree. Typed
  amounts reset when the total changes; the credit note's number stays.
*/

type TypedMode = "cash" | "upi" | "card" | "wallet" | "credit";

export const PAYMENT_MODES: Array<{ mode: TypedMode; label: string }> = [
  { mode: "cash", label: "Cash" },
  { mode: "upi", label: "UPI" },
  { mode: "card", label: "Card" },
  { mode: "wallet", label: "Wallet" },
  { mode: "credit", label: "Credit (udhar)" },
];

const MIN_PIN_LENGTH = 4;
const NO_AMOUNTS: Record<TypedMode, string> = { cash: "", upi: "", card: "", wallet: "", credit: "" };

export interface PaymentRules {
  totalMinor: number;
  needsApproval: boolean;
  hasCustomer: boolean;
  /** A credit note number to start with (from "Use for exchange"). */
  initialCreditNote?: string;
}

export interface AppliedCreditNote {
  number: string;
  amountMinor: number;
}

function typedPayments(amounts: Record<TypedMode, string>, note: AppliedCreditNote): Payment[] {
  const typed: Payment[] = PAYMENT_MODES.map(({ mode }) => ({ mode, amountMinor: parseRupees(amounts[mode]) ?? 0 }));
  return note.amountMinor > 0 ? [{ mode: "credit_note", amountMinor: note.amountMinor, reference: note.number }, ...typed] : typed;
}

export function usePaymentEntry({ totalMinor, needsApproval, hasCustomer, initialCreditNote }: PaymentRules) {
  const [amounts, setAmounts] = useState(NO_AMOUNTS);
  const [note, setNote] = useState<AppliedCreditNote>({ number: initialCreditNote ?? "", amountMinor: 0 });
  const [pin, setPin] = useState("");
  useEffect(() => {
    setAmounts(NO_AMOUNTS);
    setNote((n) => ({ ...n, amountMinor: 0 }));
  }, [totalMinor]);

  const { payments, remainingMinor } = settle(totalMinor, typedPayments(amounts, note));
  const isCreditWithoutCustomer = payments.some((p) => p.mode === "credit") && !hasCustomer;
  const isApproved = !needsApproval || pin.length >= MIN_PIN_LENGTH;
  const canSave = totalMinor > 0 && remainingMinor === 0 && !isCreditWithoutCustomer && isApproved;

  return {
    amounts,
    note,
    pin,
    payments,
    remainingMinor,
    isCreditWithoutCustomer,
    canSave,
    setPin,
    setNoteNumber: (number: string) => setNote({ number, amountMinor: 0 }),
    /** Uses the credit note's balance, up to what is still to collect. */
    applyNote: (balanceMinor: number) => setNote((n) => ({ ...n, amountMinor: Math.max(0, Math.min(balanceMinor, remainingMinor + n.amountMinor)) })),
    setAmount: (mode: TypedMode, text: string) => setAmounts((a) => ({ ...a, [mode]: text })),
    fill: (mode: TypedMode) => setAmounts((a) => ({ ...a, [mode]: rupeesText((parseRupees(a[mode]) ?? 0) + remainingMinor) })),
    reset: () => {
      setAmounts(NO_AMOUNTS);
      setNote({ number: "", amountMinor: 0 });
      setPin("");
    },
  };
}

export type PaymentEntry = ReturnType<typeof usePaymentEntry>;
