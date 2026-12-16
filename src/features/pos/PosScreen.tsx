"use client";

import { useRouter } from "next/navigation";
import { useReducer, useState, type Dispatch } from "react";
import type { BillInput, Payment, Quote } from "@/api/retail.types";
import { EmptyState, ErrorState } from "@/components/ui";
import { useQuote, useSaveBill } from "@/hooks/use-billing";
import { useLiveUpdates } from "@/hooks/use-live-updates";
import { ApiError } from "@/lib/api-client";
import { BillSummary } from "./BillSummary";
import { cartLines, cartReducer, EMPTY_CART, type CartAction, type CartState } from "./cart-state";
import { CartTable } from "./CartTable";
import { CustomerPanel } from "./CustomerPanel";
import { HeldBills } from "./HeldBills";
import { ItemSearch } from "./ItemSearch";
import { PaymentPanel } from "./PaymentPanel";

/*
  The billing counter: scan → cart (live GST totals from the API) → payment →
  Save & print opens the invoice. Hold parks the bill for later.
*/

function billInput(cart: CartState, action: BillInput["action"], counter: string): BillInput {
  const phone = cart.customerPhone.trim();
  return {
    action,
    counter,
    lines: cartLines(cart),
    billDiscount: cart.billDiscount,
    heldBillId: cart.heldBillId,
    notes: cart.notes || undefined,
    customer: phone ? { phone, name: cart.customerName.trim() || undefined } : undefined,
  };
}

interface CartColumnProps {
  slug: string;
  counter: string;
  cart: CartState;
  priced?: Quote;
  dispatch: Dispatch<CartAction>;
}

function CartColumn({ slug, counter, cart, priced, dispatch }: CartColumnProps) {
  return (
    <section aria-labelledby="pos-heading" className="flex flex-col gap-4">
      <h1 id="pos-heading" className="text-2xl font-semibold text-fg">
        Billing · {counter}
      </h1>
      <ItemSearch slug={slug} onAdd={(item) => dispatch({ type: "add", item })} />
      {cart.items.length === 0 ? (
        <EmptyState title="No items yet">Scan a barcode or search to start a bill.</EmptyState>
      ) : (
        <CartTable items={cart.items} priced={priced?.lines ?? []} dispatch={dispatch} />
      )}
      <CustomerPanel slug={slug} phone={cart.customerPhone} name={cart.customerName} onChange={(phone, name) => dispatch({ type: "customer", phone, name })} />
      <HeldBills slug={slug} onResume={(state) => dispatch({ type: "resume", state })} />
    </section>
  );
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

export function PosScreen({ slug, counter }: { slug: string; counter: string }) {
  const [cart, dispatch] = useReducer(cartReducer, EMPTY_CART);
  const lines = cartLines(cart);
  const quote = useQuote(slug, { lines, billDiscount: cart.billDiscount });
  const { submit, save, saveKey } = useSubmit(slug, () => dispatch({ type: "clear" }));
  // Bills held or saved at other counters show up here without a reload
  useLiveUpdates(slug);
  const priced = lines.length > 0 ? quote.data : undefined;
  const totalMinor = priced?.totalMinor ?? 0;
  const finalize = (payments: Payment[], pin?: string) => submit({ ...billInput(cart, "finalize", counter), payments, ...(pin ? { approval: { pin } } : {}) });
  const error = save.error ?? quote.error;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <CartColumn slug={slug} counter={counter} cart={cart} priced={priced} dispatch={dispatch} />
      <aside aria-label="Totals and payment" className="flex flex-col gap-4 rounded-card border border-line bg-surface-raised p-4">
        <BillSummary
          key={`${saveKey}-${cart.heldBillId ?? "new"}`}
          quote={priced}
          billDiscount={cart.billDiscount}
          onBillDiscount={(discount) => dispatch({ type: "billDiscount", discount })}
        />
        {error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null}
        <PaymentPanel
          key={`${saveKey}-${totalMinor}`}
          totalMinor={totalMinor}
          needsApproval={Boolean(priced?.needsApproval)}
          hasCustomer={cart.customerPhone.trim().length > 0}
          isSaving={save.isPending}
          onFinalize={finalize}
          onHold={() => submit(billInput(cart, "hold", counter))}
        />
      </aside>
    </div>
  );
}
