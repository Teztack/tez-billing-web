"use client";

import type { Customer, CustomerLedger, LedgerEntry, StoreSettings } from "@/api/retail.types";
import { PrintIcon } from "@/assets/icons";
import { Button, ErrorState, PageHeader, Spinner } from "@/components/ui";
import { useTenant } from "@/context/tenant-context";
import { useStoreSettings } from "@/hooks/use-billing";
import { useCustomerLedger } from "@/hooks/use-customers";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";

/*
  A receipt for money a customer paid against their udhar (or ahead): store, receipt number and date, who
  paid, how much and how, and what they owe now. Sized for the 80 mm thermal roll like the invoices.
*/

const MODE_LABEL: Record<string, string> = { cash: "Cash", upi: "UPI", card: "Card" };

function Line({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{term}</dt>
      <dd className="text-right tabular-nums">{value}</dd>
    </div>
  );
}

function StoreHeading({ store, storeName }: { store: StoreSettings; storeName: string }) {
  return (
    <header className="text-center">
      <p className="text-base font-semibold">{store.legalName || storeName}</p>
      {store.address ? <p className="text-xs text-muted">{store.address}</p> : null}
      {store.phone ? <p className="text-xs text-muted">Phone {store.phone}</p> : null}
      <p className="mt-2 text-xs font-semibold uppercase tracking-wide">Payment receipt</p>
    </header>
  );
}

const paidBy = (entry: LedgerEntry) => `${MODE_LABEL[entry.label] ?? entry.label}${entry.reference ? ` · ${entry.reference}` : ""}`;

function Receipt({ store, storeName, customer, entry }: { store: StoreSettings; storeName: string; customer: Customer; entry: LedgerEntry }) {
  const balance = customer.creditDueMinor;
  return (
    <article className="invoice mx-auto flex w-full max-w-sm flex-col gap-3 rounded-card border border-line bg-surface p-5 text-sm text-fg print:border-0 print:p-0">
      <StoreHeading store={store} storeName={storeName} />
      <dl className="flex flex-col gap-1 border-y border-line py-2">
        <Line term="Receipt" value={entry.receiptNumber ?? "—"} />
        <Line term="Date" value={new Date(entry.at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })} />
        <Line term="Received from" value={customer.name || customer.phone} />
        {customer.name ? <Line term="Phone" value={customer.phone} /> : null}
      </dl>
      <dl className="flex flex-col gap-1">
        <div className="flex justify-between gap-4 text-base font-semibold">
          <dt>Amount</dt>
          <dd className="tabular-nums">{formatInr(-entry.amountMinor)}</dd>
        </div>
        <Line term="Paid by" value={paidBy(entry)} />
        <Line term={balance < 0 ? "Advance with us now" : "Still owed now"} value={formatInr(Math.abs(balance))} />
      </dl>
      {entry.isCancelled ? <p className="text-center font-semibold">VOIDED: {entry.voidReason}</p> : null}
      <p className="pt-2 text-center text-xs text-muted">Thank you</p>
    </article>
  );
}

function Printable({ store, customer, entry }: { store: StoreSettings; customer: Customer; entry: LedgerEntry }) {
  const site = useTenant();
  return (
    <div className="paper-thermal">
      <div className="no-print">
        <PageHeader
          title={`Receipt ${entry.receiptNumber ?? ""}`.trim()}
          back={{ href: `/customers/${customer.id}`, label: customer.name || customer.phone }}
          actions={
            <Button icon={PrintIcon} onPress={() => window.print()}>
              Print
            </Button>
          }
        />
      </div>
      <Receipt store={store} storeName={site.name} customer={customer} entry={entry} />
    </div>
  );
}

/** The payment, its customer and the store, once all three are loaded and the payment exists. */
function receiptOf(ledger: CustomerLedger | undefined, store: StoreSettings | undefined, paymentId: string) {
  const entry = ledger?.entries.find((e) => e.kind === "payment" && e.id === paymentId);
  return ledger && store && entry ? { customer: ledger.customer, store, entry } : null;
}

export function PaymentReceipt({ slug, customerId, paymentId }: { slug: string; customerId: string; paymentId: string }) {
  const ledger = useCustomerLedger(slug, customerId);
  const store = useStoreSettings(slug);
  if (ledger.isPending || store.isPending) return <Spinner label="Loading the receipt" />;
  const found = receiptOf(ledger.data, store.data, paymentId);
  if (found) return <Printable store={found.store} customer={found.customer} entry={found.entry} />;
  const error = ledger.error ?? store.error;
  return <ErrorState message={error ? error.message : "Payment not found"} requestId={error instanceof ApiError ? error.requestId : undefined} />;
}
