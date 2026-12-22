"use client";

import { useRouter } from "next/navigation";
import { useEffect, useReducer, useState, type Dispatch } from "react";
import type { BillInput, Payment, Quote, StoreSettings } from "@/api/retail.types";
import { BarcodeIcon, BillingIcon, HoldIcon, PrintIcon } from "@/assets/icons";
import { Button, Card, EmptyState, ErrorState, PageHeader } from "@/components/ui";
import { useTenant } from "@/context/tenant-context";
import { InvoiceDocument } from "@/features/shared/invoice/InvoiceDocument";
import { invoiceFromQuote } from "@/features/shared/invoice/invoice-view";
import { useQuote, useSaveBill, useStoreSettings } from "@/hooks/use-billing";
import { useStaff } from "@/hooks/use-customers";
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
import { SaleDetails } from "./SaleDetails";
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

function CustomerCards({ slug, cart, dispatch }: Pick<FormProps, "slug" | "cart" | "dispatch">) {
  return (
    <>
      <Card as="section" title="Customer" description="Optional for cash; needed for credit, WhatsApp bills and B2B invoices.">
        <CustomerPanel
          slug={slug}
          phone={cart.customerPhone}
          name={cart.customerName}
          gstin={cart.customerGstin}
          onChange={(phone, name) => dispatch({ type: "customer", phone, name })}
          onGstin={(gstin) => dispatch({ type: "gstin", gstin })}
        />
      </Card>
      <Card as="section" title="Sale details" description="Who served the customer, and a note for the invoice.">
        <SaleDetails
          slug={slug}
          salespersonUserId={cart.salespersonUserId}
          notes={cart.notes}
          onSalesperson={(userId) => dispatch({ type: "salesperson", userId })}
          onNotes={(notes) => dispatch({ type: "notes", notes })}
        />
      </Card>
    </>
  );
}

function BillForm({ slug, cart, priced, entry, dispatch, discountKey, coupon, isApprovalNeeded }: FormProps & { isApprovalNeeded: boolean }) {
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
      <CustomerCards slug={slug} cart={cart} dispatch={dispatch} />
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

function Preview({ slug, cart, priced, store, payments }: PreviewProps & { slug: string }) {
  const site = useTenant();
  const staff = useStaff(slug);
  const staffName = staff.data?.find((s) => s.userId === cart.salespersonUserId)?.name ?? null;
  return (
    <aside aria-labelledby="preview-heading" className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-8 lg:self-start">
      <h2 id="preview-heading" className="text-base font-semibold text-fg">
        Invoice preview
      </h2>
      {priced && store ? (
        <InvoiceDocument
          view={invoiceFromQuote(priced, {
            buyerName: cart.customerName,
            buyerPhone: cart.customerPhone,
            buyerGstin: cart.customerGstin,
            notes: cart.notes,
            salesperson: staffName,
            placeOfSupply: store.stateCode,
            payments,
          })}
          store={store}
          storeName={site.name}
        />
      ) : (
        <EmptyState title="Nothing to preview yet" icon={BillingIcon}>
          The GST invoice appears here as you add items.
        </EmptyState>
      )}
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

/** The header's actions, like "Save as draft" / "Send invoice": hold the bill, or save and print it. */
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

  return (
    <div>
      <PageHeader
        id="pos-heading"
        title="New bill"
        description={`${counter} · scan items, take payment and print the GST invoice.`}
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
      <ErrorBanner errors={[save.error, isCouponError(quote.error) ? null : quote.error, copied.error]} />
      <DuplicateNotice number={cart.sourceBillId ? copied.number : null} onClear={() => dispatch({ type: "clear" })} />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <BillForm
          slug={slug}
          cart={cart}
          priced={priced}
          entry={entry}
          dispatch={dispatch}
          discountKey={`${saveKey}-${cart.heldBillId ?? "new"}`}
          coupon={coupon}
          isApprovalNeeded={isApprovalNeeded}
        />
        <Preview slug={slug} cart={cart} priced={priced} store={store.data} payments={entry.payments} />
      </div>
    </div>
  );
}
