"use client";

import { useRouter } from "next/navigation";
import { useEffect, useReducer, useState, type Dispatch, type ReactNode } from "react";
import type { BillInput, Quote } from "@/api/retail.types";
import { BarcodeIcon, Eye, HoldIcon, PrintIcon } from "@/assets/icons";
import { Button, Card, EmptyState, ErrorState, PageHeader } from "@/components/ui";
import { useQuote, useSaveBill, useStoreSettings } from "@/hooks/use-billing";
import { useLiveUpdates } from "@/hooks/use-live-updates";
import { ApiError } from "@/lib/api-client";
import { BillSummary } from "./BillSummary";
import { isCouponError, useCoupon, type CouponState } from "./use-coupon";
import { cartLines, cartReducer, EMPTY_CART, type CartAction, type CartState } from "./cart-state";
import { CartTable } from "./CartTable";
import { CustomerPanel, gstinError } from "./CustomerPanel";
import { DuplicateNotice, useDuplicate } from "./DuplicateNotice";
import { HeldBills } from "./HeldBills";
import { ItemSearch } from "@/features/shared/ItemSearch";
import { PaymentPanel } from "./PaymentPanel";
import { PreviewDialog, SaleDetailsButton } from "./PosDialogs";
import { usePaymentEntry, type PaymentEntry } from "./use-payment-entry";

/*
  The billing counter: scan → items (live GST totals from the API) and the customer on the left; discount and
  payment in a panel on the right that stays in view, with "Save & print" at its foot. The live GST invoice,
  held bills and the salesperson and note open in dialogs. "Save & print" opens the saved invoice; "Hold bill"
  parks it for later.
*/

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
    customer: phone ? { phone, name: cart.customerName.trim() || undefined, gstin: cart.customerGstin.trim() || undefined } : undefined,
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
  coupon: CouponState;
}

function ItemsColumn({ slug, cart, priced, dispatch }: Pick<FormProps, "slug" | "cart" | "priced" | "dispatch">) {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Card as="section" title="Items" description="Scan a barcode or search; scanning again adds one more.">
        <div className="flex flex-col gap-3">
          <ItemSearch slug={slug} onAdd={(item) => dispatch({ type: "add", item })} />
          {cart.items.length === 0 ? (
            <EmptyState title="No items yet" icon={BarcodeIcon}>
              Scan a barcode or search to start a bill.
            </EmptyState>
          ) : (
            <CartTable items={cart.items} priced={priced?.lines ?? []} dispatch={dispatch} />
          )}
        </div>
      </Card>
      <Card as="section" title="Customer" description="Optional for cash; needed for credit, WhatsApp bills and B2B invoices.">
        <div className="flex flex-col gap-4">
          <CustomerPanel
            slug={slug}
            phone={cart.customerPhone}
            name={cart.customerName}
            gstin={cart.customerGstin}
            onChange={(phone, name) => dispatch({ type: "customer", phone, name })}
            onGstin={(gstin) => dispatch({ type: "gstin", gstin })}
          />
          <SaleDetailsButton slug={slug} cart={cart} dispatch={dispatch} />
        </div>
      </Card>
    </div>
  );
}

function PayPanel({
  slug,
  cart,
  priced,
  entry,
  dispatch,
  discountKey,
  coupon,
  isApprovalNeeded,
  actions,
}: FormProps & { isApprovalNeeded: boolean; actions: ReactNode }) {
  return (
    <aside aria-label="Discount and payment" className="flex min-w-0 flex-col lg:sticky lg:top-6 lg:self-start">
      <Card as="section" title="Discount and payment" description="Split across cash, UPI, card, wallet and credit.">
        <div className="flex flex-col gap-4">
          <BillSummary
            key={discountKey}
            quote={priced}
            billDiscount={cart.billDiscount}
            onBillDiscount={(discount) => dispatch({ type: "billDiscount", discount })}
            couponCode={cart.couponCode}
            couponProblem={coupon.problem}
            onCoupon={coupon.apply}
          />
          <PaymentPanel slug={slug} entry={entry} needsApproval={isApprovalNeeded} />
          <div className="flex flex-wrap gap-2 border-t border-line pt-4 [&>*]:flex-1">{actions}</div>
        </div>
      </Card>
    </aside>
  );
}

const approvalOf = (isNeeded: boolean, pin: string) => (isNeeded ? { approval: { pin } } : {});

const FORBIDDEN = 403;

/** The API refused the bill because it takes the customer past their credit limit: a manager's PIN is needed. */
const isCreditLimitError = (error: Error | null) => error instanceof ApiError && error.status === FORBIDDEN && /credit limit/i.test(error.message);

function ErrorBanner({ errors }: { errors: Array<Error | null> }) {
  const error = errors.find((e) => e !== null);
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

/** The payment panel's foot: hold the bill, or save and print it. */
function PosActions({ isSaving, canHold, canSave, onHold, onSave }: PosActionsProps) {
  return (
    <>
      <Button variant="secondary" icon={HoldIcon} onPress={onHold} isDisabled={isSaving || !canHold}>
        Hold bill
      </Button>
      <Button icon={PrintIcon} onPress={onSave} isDisabled={!canSave} isLoading={isSaving}>
        {isSaving ? "Saving…" : "Save & print"}
      </Button>
    </>
  );
}

const canSaveBill = (entry: PaymentEntry, cart: CartState) => entry.canSave && !gstinError(cart.customerGstin);

export function PosScreen({ slug, counter, creditNote, duplicate }: { slug: string; counter: string; creditNote?: string; duplicate?: string }) {
  const [cart, dispatch] = useReducer(cartReducer, EMPTY_CART);
  const copied = useDuplicate(slug, duplicate, (state) => dispatch({ type: "resume", state }));
  const lines = cartLines(cart);
  const quote = useQuote(slug, { lines, billDiscount: cart.billDiscount, couponCode: cart.couponCode || undefined });
  const coupon = useCoupon(quote.error, cart.couponCode, dispatch);
  const store = useStoreSettings(slug);
  const priced = lines.length > 0 ? quote.data : undefined;
  const [isOverCreditLimit, setIsOverCreditLimit] = useState(false);
  const isApprovalNeeded = Boolean(priced?.needsApproval) || isOverCreditLimit;
  const entry = usePaymentEntry({
    totalMinor: priced?.totalMinor ?? 0,
    needsApproval: isApprovalNeeded,
    hasCustomer: cart.customerPhone.trim().length > 0,
    initialCreditNote: creditNote,
  });
  const { submit, save, saveKey } = useSubmit(slug, () => {
    dispatch({ type: "clear" });
    entry.reset();
    setIsOverCreditLimit(false);
  });
  useEffect(() => {
    if (isCreditLimitError(save.error)) setIsOverCreditLimit(true);
  }, [save.error]);
  // Bills held or saved at other counters show up here without a reload
  useLiveUpdates(slug);
  const finalize = () => submit({ ...billInput(cart, "finalize", counter), payments: entry.payments, ...approvalOf(isApprovalNeeded, entry.pin) });
  const [isPreviewing, setIsPreviewing] = useState(false);

  return (
    <div>
      <PageHeader
        id="pos-heading"
        title="New bill"
        description={`${counter} · scan items, take payment and print the GST invoice.`}
        actions={
          <>
            <HeldBills slug={slug} onResume={(state) => dispatch({ type: "resume", state })} />
            <Button variant="secondary" icon={Eye} onPress={() => setIsPreviewing(true)}>
              Preview invoice
            </Button>
          </>
        }
      />
      <ErrorBanner errors={[save.error, isCouponError(quote.error) ? null : quote.error, copied.error]} />
      <DuplicateNotice number={cart.sourceBillId ? copied.number : null} onClear={() => dispatch({ type: "clear" })} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <ItemsColumn slug={slug} cart={cart} priced={priced} dispatch={dispatch} />
        <PayPanel
          slug={slug}
          cart={cart}
          priced={priced}
          entry={entry}
          dispatch={dispatch}
          discountKey={`${saveKey}-${cart.heldBillId ?? "new"}`}
          coupon={coupon}
          isApprovalNeeded={isApprovalNeeded}
          actions={
            <PosActions
              isSaving={save.isPending}
              canHold={lines.length > 0}
              canSave={canSaveBill(entry, cart)}
              onHold={() => submit(billInput(cart, "hold", counter))}
              onSave={finalize}
            />
          }
        />
      </div>
      <PreviewDialog
        slug={slug}
        cart={cart}
        priced={priced}
        store={store.data}
        payments={entry.payments}
        isOpen={isPreviewing}
        onClose={() => setIsPreviewing(false)}
      />
    </div>
  );
}
