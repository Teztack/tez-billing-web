"use client";

import { useEffect, useState } from "react";
import type { Bill, StoreSettings } from "@/api/retail.types";
import { Copy, DeleteIcon, MessageCircle, PrintIcon } from "@/assets/icons";
import { Button, ConfirmDialog, ErrorState, Menu, PageHeader, Select, Spinner, StatusBadge, TextInput, useToast, type MenuItem } from "@/components/ui";
import { InvoiceDocument } from "@/features/shared/invoice/InvoiceDocument";
import { invoiceFromBill } from "@/features/shared/invoice/invoice-view";
import { InvoiceQrs } from "./InvoiceQrs";
import { ReviewCard } from "./ReviewCard";
import { WhatsAppDialog } from "./WhatsAppDialog";
import { useBill, useMe, useStoreSettings } from "@/hooks/use-billing";
import { useCancelBill } from "@/hooks/use-store-admin";
import { ApiError } from "@/lib/api-client";
import { canManage } from "@/lib/retail";

const STATUS_TEXT: Record<string, string> = { final: "Saved", held: "Held", cancelled: "Cancelled" };
const STATUS_TONE: Record<string, string> = { final: "active", held: "waiting", cancelled: "closed" };

/*
  One bill: the printable invoice, print on A4 or thermal, send it on WhatsApp (a dialog), and from the more
  menu duplicate it or (managers) cancel it with a reason. Opened with ?print=1 straight after "Save & print".
*/

type Paper = "a4" | "thermal";

const MIN_REASON = 3;

function CancelDialog({ slug, billId, isOpen, onClose }: { slug: string; billId: string; isOpen: boolean; onClose: () => void }) {
  const cancel = useCancelBill(slug);
  const toast = useToast();
  const [reason, setReason] = useState("");
  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Cancel this bill?"
      description="Stock and credit are reversed; the invoice number is kept, marked cancelled. This can’t be undone."
      confirmLabel={cancel.isPending ? "Cancelling…" : "Cancel bill"}
      cancelLabel="Keep the bill"
      isLoading={cancel.isPending}
      isConfirmDisabled={reason.trim().length < MIN_REASON}
      error={cancel.error?.message}
      onConfirm={() =>
        cancel.mutate(
          { id: billId, reason },
          {
            onSuccess: () => {
              onClose();
              toast("Bill cancelled");
            },
          },
        )
      }
    >
      <TextInput label="Reason for cancelling" value={reason} onChange={setReason} hint="At least 3 characters, e.g. “Customer changed mind”." />
    </ConfirmDialog>
  );
}

type Open = "whatsapp" | "cancel" | null;

function moreActions(can: ReturnType<typeof allowed>, onOpen: (open: Open) => void): MenuItem[] {
  return [
    ...(can.duplicateHref ? [{ label: "Duplicate bill", icon: Copy, href: can.duplicateHref }] : []),
    ...(can.isCancellable ? [{ label: "Cancel bill", icon: DeleteIcon, isDanger: true, onSelect: () => onOpen("cancel") }] : []),
  ];
}

function PrintActions({ paper, onPaper, more, onWhatsApp }: { paper: Paper; onPaper: (paper: Paper) => void; more: MenuItem[]; onWhatsApp?: () => void }) {
  return (
    <>
      <Select label="Paper" value={paper} onChange={(v) => onPaper(v as Paper)} className="w-44">
        <option value="thermal">Thermal 80&nbsp;mm</option>
        <option value="a4">A4</option>
      </Select>
      {onWhatsApp ? (
        <Button variant="secondary" icon={MessageCircle} className="self-end" onPress={onWhatsApp}>
          WhatsApp
        </Button>
      ) : null}
      <Button icon={PrintIcon} className="self-end" onPress={() => window.print()}>
        Print
      </Button>
      {more.length > 0 ? (
        <div className="self-end">
          <Menu label="More actions for this bill" items={more} />
        </div>
      ) : null}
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
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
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
        actions={
          <PrintActions
            paper={paper}
            onPaper={setPaper}
            more={moreActions(can, setOpen)}
            onWhatsApp={bill.status === "final" ? () => setOpen("whatsapp") : undefined}
          />
        }
      />
      <div className="flex max-w-3xl flex-col gap-6">
        <ImportedNote bill={bill} />
        <ReviewCard slug={slug} bill={bill} canReview={canCancel} />
        <InvoiceDocument
          view={invoiceFromBill(bill)}
          store={store}
          storeName={storeName}
          extras={<InvoiceQrs slug={slug} bill={bill} store={store} storeName={storeName} />}
        />
        <WhatsAppDialog slug={slug} billId={bill.id} customerPhone={bill.customer?.phone ?? null} isOpen={open === "whatsapp"} onClose={close} />
        {can.isCancellable ? <CancelDialog slug={slug} billId={bill.id} isOpen={open === "cancel"} onClose={close} /> : null}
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
