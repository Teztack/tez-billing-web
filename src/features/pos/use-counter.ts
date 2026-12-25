"use client";

import { useRouter } from "next/navigation";
import { useEffect, useReducer, useState } from "react";
import type { BillInput, Payment } from "@/api/retail.types";
import { useQuote, useSaveBill } from "@/hooks/use-billing";
import { useLiveUpdates } from "@/hooks/use-live-updates";
import { ApiError } from "@/lib/api-client";
import { cartLines, cartReducer, EMPTY_CART, type CartState } from "./cart-state";
import { gstinError } from "./CustomerPanel";
import { useDuplicate } from "./DuplicateNotice";
import type { QuickMode } from "./QuickPay";
import { useCoupon } from "./use-coupon";
import { usePaymentEntry, type PaymentEntry } from "./use-payment-entry";

/*
  The counter's state and actions: the cart priced live by the API, the payment typed so far, and saving it —
  hold, save & print with the typed payments, or one click paying the whole bill in one mode.
*/

const FORBIDDEN = 403;
const MIN_PIN = 4;

function billInput(cart: CartState, action: BillInput["action"], counter: string): BillInput {
  const phone = cart.customerPhone.trim();
  return {
    action,
    counter,
    lines: cartLines(cart),
    billDiscount: cart.billDiscount,
    couponCode: cart.couponCode || undefined,
    heldBillId: cart.heldBillId,
    notes: cart.notes || undefined,
    salespersonUserId: cart.salespersonUserId,
    sourceBillId: cart.sourceBillId,
    customer: phone
      ? {
          phone,
          name: cart.customerName.trim() || undefined,
          gstin: cart.customerGstin.trim() || undefined,
          address: cart.customerAddress?.trim() || undefined,
        }
      : undefined,
  };
}

/** Save (hold or finalize) with a fresh idempotency key per bill; a final bill opens its invoice for printing. */
function useSubmit(slug: string, onSaved: () => void) {
  const router = useRouter();
  const save = useSaveBill(slug);
  const [saveKey, setSaveKey] = useState(() => crypto.randomUUID());
  function submit(input: BillInput) {
    save.mutate(
      { input, idempotencyKey: saveKey },
      {
        onSuccess: (bill) => {
          onSaved();
          setSaveKey(crypto.randomUUID());
          if (bill.status === "final") router.push(`/bills/${bill.id}?print=1`);
        },
      },
    );
  }
  return { submit, save, saveKey };
}

const approvalOf = (isNeeded: boolean, pin: string) => (isNeeded ? { approval: { pin } } : {});

/** The API refused the bill because it takes the customer past their credit limit: a manager's PIN is needed. */
const isCreditLimitError = (error: Error | null) => error instanceof ApiError && error.status === FORBIDDEN && /credit limit/i.test(error.message);

export const canSaveBill = (entry: PaymentEntry, cart: CartState) => entry.canSave && !gstinError(cart.customerGstin);

/** One click pays the whole bill: only when the total is settled, nothing else is typed and any PIN is in. */
function canQuickPay(entry: PaymentEntry & { isApprovalNeeded: boolean }, cart: CartState, total: number, isFresh: boolean) {
  const isApproved = !entry.isApprovalNeeded || entry.pin.length >= MIN_PIN;
  return total > 0 && isFresh && !gstinError(cart.customerGstin) && !entry.note.number && isApproved;
}

/** The cart, its live price and the payment typed so far. */
function usePricedCart(slug: string, creditNote?: string, duplicate?: string) {
  const [cart, dispatch] = useReducer(cartReducer, EMPTY_CART);
  const copied = useDuplicate(slug, duplicate, (state) => dispatch({ type: "resume", state }));
  const lines = cartLines(cart);
  const quote = useQuote(slug, { lines, billDiscount: cart.billDiscount, couponCode: cart.couponCode || undefined });
  const coupon = useCoupon(quote.error, cart.couponCode, dispatch);
  const priced = lines.length > 0 ? quote.data : undefined;
  const [isOverCreditLimit, setIsOverCreditLimit] = useState(false);
  const isApprovalNeeded = Boolean(priced?.needsApproval) || isOverCreditLimit;
  const payment = usePaymentEntry({
    totalMinor: priced?.totalMinor ?? 0,
    needsApproval: isApprovalNeeded,
    hasCustomer: cart.customerPhone.trim().length > 0,
    initialCreditNote: creditNote,
  });
  const entry = { ...payment, isApprovalNeeded };
  return { cart, dispatch, copied, lines, quote, coupon, priced, entry, setIsOverCreditLimit };
}

export function useCounter(slug: string, counter: string, creditNote?: string, duplicate?: string) {
  const bill = usePricedCart(slug, creditNote, duplicate);
  const { cart, entry, priced, lines } = bill;
  const { submit, save, saveKey } = useSubmit(slug, () => {
    bill.dispatch({ type: "clear" });
    entry.reset();
    bill.setIsOverCreditLimit(false);
  });
  const { setIsOverCreditLimit } = bill;
  useEffect(() => {
    if (isCreditLimitError(save.error)) setIsOverCreditLimit(true);
  }, [save.error, setIsOverCreditLimit]);
  // Bills held or saved at other counters show up here without a reload
  useLiveUpdates(slug);
  const total = priced?.totalMinor ?? 0;
  const pay = (payments: Payment[]) => submit({ ...billInput(cart, "finalize", counter), payments, ...approvalOf(entry.isApprovalNeeded, entry.pin) });
  return {
    ...bill,
    save,
    saveKey,
    canHold: lines.length > 0 && !save.isPending,
    canSave: canSaveBill(entry, cart) && !save.isPending,
    isQuickReady: canQuickPay(entry, cart, total, !bill.quote.isFetching),
    hold: () => submit(billInput(cart, "hold", counter)),
    finalize: () => pay(entry.payments),
    quickPay: (mode: QuickMode) => pay([{ mode, amountMinor: total }]),
  };
}
