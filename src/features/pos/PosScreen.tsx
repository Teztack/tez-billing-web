"use client";

import { useState, type ReactNode } from "react";
import type { Customer } from "@/api/retail.types";
import { Eye, HoldIcon, PrintIcon } from "@/assets/icons";
import { Button, ErrorState, PageHeader } from "@/components/ui";
import { useStoreSettings } from "@/hooks/use-billing";
import { ApiError } from "@/lib/api-client";
import { DuplicateNotice } from "./DuplicateNotice";
import { HeldBills } from "./HeldBills";
import { ItemsColumn, PayPanel } from "./PosColumns";
import { PreviewDialog } from "./PosDialogs";
import { ShortcutHints, usePosShortcuts } from "./PosShortcuts";
import { isCouponError } from "./use-coupon";
import { useCounter } from "./use-counter";
import type { QuickMode } from "./QuickPay";
import { UpiPayDialog } from "./UpiPayDialog";
import { useTenant } from "@/context/tenant-context";

/*
  The billing counter, built to need as few steps as possible: scan, search (suggestions as you type) or tap a
  best seller; the customer fills in from their phone number, with their usual items and what goes with the bill
  one tap away; one click pays cash, UPI or card in full and prints. Split payments, held bills, the salesperson
  and note, and the invoice preview are a click further. Shortcuts: F2 search, F4 customer, F8 hold, F9 print.
*/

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

function Header({ counter, actions }: { counter: string; actions: ReactNode }) {
  return (
    <PageHeader
      id="pos-heading"
      title="New bill"
      description={
        <span className="flex flex-col gap-1.5">
          <span>{`${counter} · scan items, take payment and print the GST invoice.`}</span>
          <ShortcutHints />
        </span>
      }
      actions={actions}
    />
  );
}

export function PosScreen({ slug, counter, creditNote, duplicate }: { slug: string; counter: string; creditNote?: string; duplicate?: string }) {
  const c = useCounter(slug, counter, creditNote, duplicate);
  const store = useStoreSettings(slug);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [known, setKnown] = useState<Customer | null>(null);
  const [isUpiOpen, setIsUpiOpen] = useState(false);
  const site = useTenant();
  const upiId = store.data?.upiId ?? null;
  // UPI shows the pay QR first when the store has a UPI ID; cash and card save straight away
  const onQuickPay = (mode: QuickMode) => (mode === "upi" && upiId ? setIsUpiOpen(true) : c.quickPay(mode));
  usePosShortcuts({ canHold: c.canHold, canSave: c.canSave, onHold: c.hold, onSave: c.finalize });
  return (
    <div>
      <Header
        counter={counter}
        actions={
          <>
            <HeldBills slug={slug} onResume={(state) => c.dispatch({ type: "resume", state })} />
            <Button variant="secondary" icon={Eye} onPress={() => setIsPreviewing(true)}>
              Preview invoice
            </Button>
          </>
        }
      />
      <ErrorBanner errors={[c.save.error, isCouponError(c.quote.error) ? null : c.quote.error, c.copied.error]} />
      <DuplicateNotice number={c.cart.sourceBillId ? c.copied.number : null} onClear={() => c.dispatch({ type: "clear" })} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <ItemsColumn slug={slug} cart={c.cart} priced={c.priced} dispatch={c.dispatch} known={known} onKnown={setKnown} />
        <PayPanel
          slug={slug}
          cart={c.cart}
          priced={c.priced}
          entry={c.entry}
          dispatch={c.dispatch}
          discountKey={`${c.saveKey}-${c.cart.heldBillId ?? "new"}`}
          coupon={c.coupon}
          isApprovalNeeded={c.entry.isApprovalNeeded}
          quickPay={{ isReady: c.isQuickReady, isSaving: c.save.isPending, onPay: onQuickPay }}
          actions={<PosActions isSaving={c.save.isPending} canHold={c.lines.length > 0} canSave={c.canSave} onHold={c.hold} onSave={c.finalize} />}
        />
      </div>
      {upiId ? (
        <UpiPayDialog
          isOpen={isUpiOpen}
          onClose={() => setIsUpiOpen(false)}
          upiId={upiId}
          storeName={site.name}
          amountMinor={c.priced?.totalMinor ?? 0}
          isSaving={c.save.isPending}
          onPaid={() => c.quickPay("upi")}
        />
      ) : null}
      <PreviewDialog
        slug={slug}
        cart={c.cart}
        priced={c.priced}
        store={store.data}
        payments={c.entry.payments}
        isOpen={isPreviewing}
        onClose={() => setIsPreviewing(false)}
      />
    </div>
  );
}
