"use client";

import { useEffect, useState } from "react";
import type { Bill, StoreSettings } from "@/api/retail.types";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, Card, ErrorState, Spinner, TextInput } from "@/components/ui";
import { DeleteIcon, PrintIcon } from "@/assets/icons";
import { inputClass } from "@/components/ui/TextInput";
import { InvoiceDocument } from "@/features/shared/invoice/InvoiceDocument";
import { invoiceFromBill } from "@/features/shared/invoice/invoice-view";
import { useBill, useMe, useStoreSettings } from "@/hooks/use-billing";
import { useCancelBill } from "@/hooks/use-store-admin";
import { ApiError } from "@/lib/api-client";
import { canManage } from "@/lib/retail";

const STATUS_TEXT: Record<string, string> = { final: "Saved", held: "Held", cancelled: "Cancelled" };

/*
  One bill: the printable invoice, print on A4 or thermal, and (managers) cancel
  with a reason. Opened with ?print=1 straight after "Save & print".
*/

type Paper = "a4" | "thermal";

const MIN_REASON = 3;

function CancelForm({ slug, billId }: { slug: string; billId: string }) {
  const cancel = useCancelBill(slug);
  const [reason, setReason] = useState("");
  return (
    <Card as="section" title="Cancel this bill" description="Stock and credit are reversed; the invoice number is kept, marked cancelled." className="no-print">
      <div className="flex items-end gap-2">
        <TextInput className="flex-1" label="Reason for cancelling" value={reason} onChange={setReason} error={cancel.error?.message} />
        <Button variant="secondary" isDisabled={reason.trim().length < MIN_REASON || cancel.isPending} onPress={() => cancel.mutate({ id: billId, reason })}>
          <DeleteIcon aria-hidden="true" /> Cancel bill
        </Button>
      </div>
    </Card>
  );
}

function PrintActions({ paper, onPaper }: { paper: Paper; onPaper: (paper: Paper) => void }) {
  return (
    <>
      <label className="flex items-center gap-2 text-sm text-muted">
        Paper
        <select value={paper} onChange={(e) => onPaper(e.target.value as Paper)} className={`${inputClass} w-40`}>
          <option value="thermal">Thermal 80 mm</option>
          <option value="a4">A4</option>
        </select>
      </label>
      <Button onPress={() => window.print()}>
        <PrintIcon aria-hidden="true" /> Print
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

function LoadedInvoice({ slug, bill, store, storeName, canCancel }: LoadedProps) {
  const [paper, setPaper] = useState<Paper>("thermal");
  return (
    <div className={`paper-${paper}`}>
      <PageHeader
        title={bill.invoiceNumber ?? "Held bill"}
        description={`${STATUS_TEXT[bill.status] ?? bill.status} · ${bill.counter}`}
        crumbs={[{ label: "Bills", href: "/bills" }, { label: bill.invoiceNumber ?? "Held bill" }]}
        actions={<PrintActions paper={paper} onPaper={setPaper} />}
      />
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <InvoiceDocument view={invoiceFromBill(bill)} store={store} storeName={storeName} />
        {canCancel && bill.status === "final" ? <CancelForm slug={slug} billId={bill.id} /> : null}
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
