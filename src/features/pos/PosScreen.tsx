"use client";

import { useRouter } from "next/navigation";
import { useReducer, useState, type Dispatch } from "react";
import type { BillInput, Payment, Quote, StoreSettings } from "@/api/retail.types";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, Card, EmptyState, ErrorState } from "@/components/ui";
import { HoldIcon, PrintIcon } from "@/assets/icons";
import { useTenant } from "@/context/tenant-context";
import { InvoiceDocument } from "@/features/shared/invoice/InvoiceDocument";
import { invoiceFromQuote } from "@/features/shared/invoice/invoice-view";
import { useQuote, useSaveBill, useStoreSettings } from "@/hooks/use-billing";
import { useLiveUpdates } from "@/hooks/use-live-updates";
import { ApiError } from "@/lib/api-client";
import { BillSummary } from "./BillSummary";
import { cartLines, cartReducer, EMPTY_CART, type CartAction, type CartState } from "./cart-state";
import { CartTable } from "./CartTable";
import { CustomerPanel } from "./CustomerPanel";
import { HeldBills } from "./HeldBills";
import { ItemSearch } from "./ItemSearch";
import { PaymentPanel } from "./PaymentPanel";
import { usePaymentEntry, type PaymentEntry } from "./use-payment-entry";

/*
  The billing counter: scan → items (live GST totals from the API) → customer →
  discount and payment, with the GST invoice previewed live on the right.
  "Save & print" opens the saved invoice; "Hold bill" parks it for later.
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

interface FormProps {
  slug: string;
  cart: CartState;
  priced?: Quote;
  entry: PaymentEntry;
  dispatch: Dispatch<CartAction>;
  discountKey: string;
}

function BillForm({ slug, cart, priced, entry, dispatch, discountKey }: FormProps) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card as="section" title="Items" description="Scan a barcode or search; scanning again adds one more.">
        <div className="flex flex-col gap-3">
          <ItemSearch slug={slug} onAdd={(item) => dispatch({ type: "add", item })} />
          {cart.items.length === 0 ? (
            <EmptyState title="No items yet">Scan a barcode or search to start a bill.</EmptyState>
          ) : (
            <CartTable items={cart.items} priced={priced?.lines ?? []} dispatch={dispatch} />
          )}
        </div>
      </Card>
      <Card as="section" title="Customer" description="Optional for cash; needed for credit and WhatsApp bills.">
        <CustomerPanel
          slug={slug}
          phone={cart.customerPhone}
          name={cart.customerName}
          onChange={(phone, name) => dispatch({ type: "customer", phone, name })}
        />
      </Card>
      <Card as="section" title="Discount and payment" description="Split across cash, UPI, card, wallet and credit.">
        <div className="flex flex-col gap-4">
          <BillSummary
            key={discountKey}
            quote={priced}
            billDiscount={cart.billDiscount}
            onBillDiscount={(discount) => dispatch({ type: "billDiscount", discount })}
          />
          <PaymentPanel slug={slug} entry={entry} needsApproval={Boolean(priced?.needsApproval)} />
        </div>
      </Card>
      <HeldBills slug={slug} onResume={(state) => dispatch({ type: "resume", state })} />
    </div>
  );
}

interface PreviewProps {
  cart: CartState;
  priced?: Quote;
  store?: StoreSettings;
  payments: Payment[];
}

function Preview({ cart, priced, store, payments }: PreviewProps) {
  const site = useTenant();
  return (
    <aside aria-label="Invoice preview" className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-6 lg:self-start">
      <h2 className="text-sm font-semibold text-fg">Preview</h2>
      {priced && store ? (
        <InvoiceDocument
          view={invoiceFromQuote(priced, { buyerName: cart.customerName, buyerPhone: cart.customerPhone, placeOfSupply: store.stateCode, payments })}
          store={store}
          storeName={site.name}
        />
      ) : (
        <div className="rounded-card border border-dashed border-line bg-surface p-10 text-center text-sm text-muted">
          The invoice appears here as you add items.
        </div>
      )}
    </aside>
  );
}

const approvalOf = (priced: Quote | undefined, pin: string) => (priced?.needsApproval ? { approval: { pin } } : {});

function ErrorBanner({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <div className="mb-4">
      <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />
    </div>
  );
}

interface PosActionsProps {
  isSaving: boolean;
  canHold: boolean;
  canSave: boolean;
  onHold: () => void;
  onSave: () => void;
}

/** The header's actions, like "Save as draft" / "Send invoice": hold the bill, or save and print it. */
function PosActions({ isSaving, canHold, canSave, onHold, onSave }: PosActionsProps) {
  return (
    <>
      <Button variant="secondary" onPress={onHold} isDisabled={isSaving || !canHold}>
        <HoldIcon aria-hidden="true" /> Hold bill
      </Button>
      <Button onPress={onSave} isDisabled={!canSave || isSaving}>
        <PrintIcon aria-hidden="true" /> {isSaving ? "Saving…" : "Save & print"}
      </Button>
    </>
  );
}

export function PosScreen({ slug, counter, creditNote }: { slug: string; counter: string; creditNote?: string }) {
  const [cart, dispatch] = useReducer(cartReducer, EMPTY_CART);
  const lines = cartLines(cart);
  const quote = useQuote(slug, { lines, billDiscount: cart.billDiscount });
  const store = useStoreSettings(slug);
  const priced = lines.length > 0 ? quote.data : undefined;
  const entry = usePaymentEntry({
    totalMinor: priced?.totalMinor ?? 0,
    needsApproval: Boolean(priced?.needsApproval),
    hasCustomer: cart.customerPhone.trim().length > 0,
    initialCreditNote: creditNote,
  });
  const { submit, save, saveKey } = useSubmit(slug, () => {
    dispatch({ type: "clear" });
    entry.reset();
  });
  // Bills held or saved at other counters show up here without a reload
  useLiveUpdates(slug);
  const finalize = () => submit({ ...billInput(cart, "finalize", counter), payments: entry.payments, ...approvalOf(priced, entry.pin) });

  return (
    <div>
      <PageHeader
        titleId="pos-heading"
        title={`Billing · ${counter}`}
        description="Scan items, take payment and print the GST invoice."
        crumbs={[{ label: "Billing", href: "/pos" }, { label: "New bill" }]}
        actions={
          <PosActions
            isSaving={save.isPending}
            canHold={lines.length > 0}
            canSave={entry.canSave}
            onHold={() => submit(billInput(cart, "hold", counter))}
            onSave={finalize}
          />
        }
      />
      <ErrorBanner error={save.error ?? quote.error} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
        <BillForm slug={slug} cart={cart} priced={priced} entry={entry} dispatch={dispatch} discountKey={`${saveKey}-${cart.heldBillId ?? "new"}`} />
        <Preview cart={cart} priced={priced} store={store.data} payments={entry.payments} />
      </div>
    </div>
  );
}
