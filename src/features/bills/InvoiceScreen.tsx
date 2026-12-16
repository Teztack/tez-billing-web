"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Bill, StoreSettings } from "@/api/retail.types";
import { Button, ErrorState, Spinner, TextInput } from "@/components/ui";
import { useBill, useMe, useStoreSettings } from "@/hooks/use-billing";
import { useCancelBill } from "@/hooks/use-store-admin";
import { ApiError } from "@/lib/api-client";
import { canManage } from "@/lib/retail";
import { InvoiceDocument } from "./InvoiceDocument";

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
    <div className="no-print flex items-end gap-2">
      <TextInput className="flex-1" label="Reason for cancelling" value={reason} onChange={setReason} error={cancel.error?.message} />
      <Button variant="secondary" isDisabled={reason.trim().length < MIN_REASON || cancel.isPending} onPress={() => cancel.mutate({ id: billId, reason })}>
        Cancel bill
      </Button>
    </div>
  );
}

function Toolbar({ paper, onPaper }: { paper: Paper; onPaper: (paper: Paper) => void }) {
  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <Link href="/pos" className="text-fg underline">
        ← New bill
      </Link>
      <label className="ml-auto flex items-center gap-2 text-fg">
        Paper
        <select value={paper} onChange={(e) => onPaper(e.target.value as Paper)} className="min-h-11 rounded-card border border-line bg-surface px-2 text-fg">
          <option value="thermal">Thermal 80 mm</option>
          <option value="a4">A4</option>
        </select>
      </label>
      <Button onPress={() => window.print()}>Print</Button>
    </div>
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
    <div className={`flex flex-col gap-4 paper-${paper}`}>
      <Toolbar paper={paper} onPaper={setPaper} />
      <InvoiceDocument bill={bill} store={store} storeName={storeName} />
      {canCancel && bill.status === "final" ? <CancelForm slug={slug} billId={bill.id} /> : null}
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
