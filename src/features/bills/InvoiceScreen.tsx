"use client";

import { useEffect, useState } from "react";
import type { Bill, StoreSettings } from "@/api/retail.types";
import { Copy, DeleteIcon, PrintIcon } from "@/assets/icons";
import { Button, Card, ErrorState, LinkButton, PageHeader, Select, Spinner, StatusBadge, TextInput } from "@/components/ui";
import { InvoiceDocument } from "@/features/shared/invoice/InvoiceDocument";
import { invoiceFromBill } from "@/features/shared/invoice/invoice-view";
import { ReviewCard } from "./ReviewCard";
import { WhatsAppCard } from "./WhatsAppCard";
import { useBill, useMe, useStoreSettings } from "@/hooks/use-billing";
import { useCancelBill } from "@/hooks/use-store-admin";
import { ApiError } from "@/lib/api-client";
import { canManage } from "@/lib/retail";

const STATUS_TEXT: Record<string, string> = { final: "Saved", held: "Held", cancelled: "Cancelled" };
const STATUS_TONE: Record<string, string> = { final: "active", held: "waiting", cancelled: "closed" };

/*
  One bill: the printable invoice, print on A4 or thermal, and (managers) cancel
  with a reason. Opened with ?print=1 straight after "Save & print".
*/

type Paper = "a4" | "thermal";

const MIN_REASON = 3;

function CancelForm({ slug, billId }: { slug: string; billId: string }) {
  const cancel = useCancelBill(slug);
  const [reason, setReason] = useState("");
  const [isConfirming, setIsConfirming] = useState(false);
  return (
    <Card as="section" title="Cancel this bill" description="Stock and credit are reversed; the invoice number is kept, marked cancelled." className="no-print">
      <div className="flex flex-col gap-4">
        <TextInput
          label="Reason for cancelling"
          value={reason}
          onChange={setReason}
          error={cancel.error?.message}
          hint="At least 3 characters, e.g. “Customer changed mind”."
        />
        {isConfirming ? (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-control border border-line-strong bg-danger-soft p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm text-danger">This can’t be undone. Cancel the bill?</p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onPress={() => setIsConfirming(false)}>
                Keep the bill
              </Button>
              <Button variant="danger" size="sm" icon={DeleteIcon} isLoading={cancel.isPending} onPress={() => cancel.mutate({ id: billId, reason })}>
                {cancel.isPending ? "Cancelling…" : "Yes, cancel it"}
              </Button>
            </div>
          </div>
        ) : (
          <div>
            <Button variant="danger" icon={DeleteIcon} isDisabled={reason.trim().length < MIN_REASON} onPress={() => setIsConfirming(true)}>
              Cancel bill
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

function PrintActions({ paper, onPaper, duplicateHref }: { paper: Paper; onPaper: (paper: Paper) => void; duplicateHref?: string }) {
  return (
    <>
      {duplicateHref ? (
        <LinkButton href={duplicateHref} icon={Copy} className="self-end">
          Duplicate bill
        </LinkButton>
      ) : null}
      <Select label="Paper" value={paper} onChange={(v) => onPaper(v as Paper)} className="w-44">
        <option value="thermal">Thermal 80&nbsp;mm</option>
        <option value="a4">A4</option>
      </Select>
      <Button icon={PrintIcon} className="self-end" onPress={() => window.print()}>
        Print
      </Button>
    </>
  );
}

interface LoadedProps {
  slug: string;
  bill: Bill;
  store: StoreSettings;
  storeName: string;
  canCancel: boolean;
}

/** What this bill allows: a duplicate (not of held or imported bills), cancelling (managers, final bills made here). */
function allowed(bill: Bill, canCancel: boolean) {
  const isMadeHere = !bill.isImported;
  return {
    duplicateHref: bill.status !== "held" && isMadeHere ? `/pos?duplicate=${encodeURIComponent(bill.id)}` : undefined,
    isCancellable: canCancel && bill.status === "final" && isMadeHere,
  };
}

function ImportedNote({ bill }: { bill: Bill }) {
  if (!bill.isImported) return null;
  return (
    <p className="no-print text-sm text-muted">
      Brought in from before Tezretail: it didn&apos;t move stock or cash, and GST reports leave it out (its GST was filed already).
    </p>
  );
}

function LoadedInvoice({ slug, bill, store, storeName, canCancel }: LoadedProps) {
  const [paper, setPaper] = useState<Paper>("thermal");
  const can = allowed(bill, canCancel);
  return (
    <div className={`paper-${paper}`}>
      <PageHeader
        title={bill.invoiceNumber ?? "Held bill"}
        back={{ href: "/bills", label: "Bills" }}
        description={
          <span className="flex items-center gap-2">
            <StatusBadge status={STATUS_TONE[bill.status] ?? bill.status} label={STATUS_TEXT[bill.status] ?? bill.status} />
            Counter {bill.counter}
          </span>
        }
        actions={<PrintActions paper={paper} onPaper={setPaper} duplicateHref={can.duplicateHref} />}
      />
      <div className="flex max-w-3xl flex-col gap-10">
        <ImportedNote bill={bill} />
        <ReviewCard slug={slug} bill={bill} canReview={canCancel} />
        <InvoiceDocument view={invoiceFromBill(bill)} store={store} storeName={storeName} />
        {bill.status === "final" ? <WhatsAppCard slug={slug} billId={bill.id} customerPhone={bill.customer?.phone ?? null} /> : null}
        {can.isCancellable ? <CancelForm slug={slug} billId={bill.id} /> : null}
      </div>
    </div>
  );
}

function LoadError({ error }: { error: Error | null }) {
  return <ErrorState message={error?.message ?? "Not found"} requestId={error instanceof ApiError ? error.requestId : undefined} />;
}

export function InvoiceScreen({ slug, billId, storeName, shouldPrint }: { slug: string; billId: string; storeName: string; shouldPrint: boolean }) {
  const bill = useBill(slug, billId);
  const store = useStoreSettings(slug);
  const me = useMe(slug);
  const isReady = Boolean(bill.data && store.data);

  useEffect(() => {
    if (shouldPrint && isReady) window.print();
  }, [shouldPrint, isReady]);

  if (bill.isPending || store.isPending) return <Spinner label="Loading the invoice" />;
  if (!bill.data || !store.data) return <LoadError error={bill.error ?? store.error} />;
  return <LoadedInvoice slug={slug} bill={bill.data} store={store.data} storeName={storeName} canCancel={canManage(me.data?.role)} />;
}
