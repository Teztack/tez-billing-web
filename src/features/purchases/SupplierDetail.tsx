"use client";

import Link from "next/link";
import { useState } from "react";
import type { Supplier, SupplierLedgerEntry } from "@/api/admin/purchases.api";
import { Archive, ArchiveRestore, BillsIcon, CalendarIcon, DeleteIcon, PlusIcon, WalletIcon } from "@/assets/icons";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LinkButton,
  PageHeader,
  SectionHeader,
  Spinner,
  StatTile,
  Table,
  TableCell,
  TableRow,
  TextInput,
  Menu,
  useToast,
  type MenuItem,
} from "@/components/ui";
import { useSupplierLedger, useUpdateSupplier, useVoidSupplierPayment } from "@/hooks/use-purchases";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";
import { DeleteSupplierDialog, SupplierTermsDialog } from "./ManageSupplier";
import { PaySupplierDialog } from "./PaySupplier";
import { balanceText, dateText, payModeLabel, signedInr } from "./purchase-labels";

/*
  One supplier: what you owe them and the ledger — opening balance, purchase bills (+), payments and returns
  (−), newest first, with the balance after each. "Record payment" and the credit terms open dialogs; archive and
  delete sit in the more menu.
*/

const COLUMNS = [
  { label: "Date" },
  { label: "What" },
  { label: "Amount", isNumeric: true },
  { label: "Balance", isNumeric: true },
  { label: "Actions", isLabelHidden: true },
];
const MIN_REASON = 3;

const linkClass = "font-medium text-accent underline underline-offset-4 hover:no-underline";

function What({ entry }: { entry: SupplierLedgerEntry }) {
  if (entry.kind === "opening") return <span>Opening balance</span>;
  if (entry.kind === "payment") {
    return (
      <span className="flex flex-wrap items-center gap-2">
        <span>
          Paid by {payModeLabel(entry.label)}
          {entry.reference ? <span className="text-subtle"> · {entry.reference}</span> : null}
        </span>
        {entry.isCancelled ? <Badge>Voided</Badge> : null}
      </span>
    );
  }
  if (entry.kind === "debit_note") {
    return (
      <span>
        Returned goods, {entry.label}
        {entry.reference ? <span className="text-subtle"> · {entry.reference}</span> : null}
      </span>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span>
        Bill {entry.reference} ·{" "}
        <Link href={`/purchases/${entry.id}`} className={linkClass}>
          {entry.label}
        </Link>
      </span>
      {entry.isCancelled ? <Badge>Cancelled</Badge> : null}
    </span>
  );
}

function VoidDialog({ slug, supplierId, entry, onClose }: { slug: string; supplierId: string; entry: SupplierLedgerEntry | null; onClose: () => void }) {
  const voiding = useVoidSupplierPayment(slug, supplierId);
  const toast = useToast();
  const [reason, setReason] = useState("");
  return (
    <ConfirmDialog
      isOpen={entry !== null}
      onClose={onClose}
      title={entry ? `Void the payment of ${formatInr(-entry.amountMinor)}?` : ""}
      description="The bills it settled open again, and you owe that amount again."
      confirmLabel="Void payment"
      isConfirmDisabled={reason.trim().length < MIN_REASON}
      isLoading={voiding.isPending}
      error={voiding.error?.message}
      onConfirm={() =>
        entry &&
        voiding.mutate(
          { paymentId: entry.id, reason: reason.trim() },
          {
            onSuccess: () => {
              setReason("");
              onClose();
              toast("Payment voided");
            },
          },
        )
      }
    >
      <TextInput label="Reason" value={reason} onChange={setReason} placeholder="e.g. Cheque bounced" />
    </ConfirmDialog>
  );
}

function Ledger({ slug, supplierId, entries }: { slug: string; supplierId: string; entries: SupplierLedgerEntry[] }) {
  const [voiding, setVoiding] = useState<SupplierLedgerEntry | null>(null);
  if (entries.length <= 1) {
    return (
      <EmptyState title="Nothing bought or paid yet" icon={BillsIcon}>
        Purchase bills, payments and returns for this supplier appear here.
      </EmptyState>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <VoidDialog slug={slug} supplierId={supplierId} entry={voiding} onClose={() => setVoiding(null)} />
      <Table caption="Supplier ledger" columns={COLUMNS}>
        {entries.map((e) => (
          <TableRow key={`${e.kind}-${e.id}`}>
            <TableCell isMuted className="whitespace-nowrap">
              {dateText(e.date)}
            </TableCell>
            <TableCell>
              <What entry={e} />
            </TableCell>
            <TableCell isNumeric className={e.isCancelled ? "text-subtle line-through" : undefined}>
              {e.kind === "opening" ? formatInr(e.amountMinor) : signedInr(e.amountMinor)}
            </TableCell>
            <TableCell isNumeric isMuted>
              {formatInr(e.balanceAfterMinor)}
            </TableCell>
            <TableCell className="py-1">
              {e.kind === "payment" && !e.isCancelled ? (
                <Button variant="ghost" size="sm" onPress={() => setVoiding(e)} label={`Void the payment of ${formatInr(-e.amountMinor)}`}>
                  Void
                </Button>
              ) : null}
            </TableCell>
          </TableRow>
        ))}
      </Table>
    </div>
  );
}

const subtitle = (s: Supplier) =>
  [s.contactName || null, s.phone || null, s.gstin ? `GSTIN ${s.gstin}` : null, s.stateCode ? `State ${s.stateCode}` : null].filter(Boolean).join(" · ") ||
  undefined;

type Open = "pay" | "terms" | "delete" | null;

function Actions({ slug, supplier, onOpen }: { slug: string; supplier: Supplier; onOpen: (o: Open) => void }) {
  const update = useUpdateSupplier(slug, supplier.id);
  const toast = useToast();
  const more: MenuItem[] = [
    { label: "Credit terms", icon: CalendarIcon, onSelect: () => onOpen("terms") },
    {
      label: supplier.isArchived ? "Restore" : "Archive",
      icon: supplier.isArchived ? ArchiveRestore : Archive,
      onSelect: () =>
        update.mutate({ isArchived: !supplier.isArchived }, { onSuccess: () => toast(supplier.isArchived ? "Supplier restored" : "Supplier archived") }),
    },
    { label: "Delete", icon: DeleteIcon, isDanger: true, onSelect: () => onOpen("delete") },
  ];
  return (
    <>
      <Button variant="secondary" icon={WalletIcon} onPress={() => onOpen("pay")}>
        Record payment
      </Button>
      <LinkButton href={`/purchases?new=1&supplier=${supplier.id}`} variant="primary" icon={PlusIcon}>
        New purchase
      </LinkButton>
      <Menu label="More actions for this supplier" items={more} />
    </>
  );
}

export function SupplierDetail({ slug, id }: { slug: string; id: string }) {
  const { data, error, isPending } = useSupplierLedger(slug, id);
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  if (isPending) return <Spinner label="Loading the supplier" />;
  if (error || !data) return <ErrorState message={error?.message ?? "Not found"} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  const { supplier } = data;
  return (
    <div>
      <PageHeader
        title={supplier.name}
        back={{ href: "/suppliers", label: "Suppliers" }}
        description={supplier.isArchived ? <Badge>Archived</Badge> : subtitle(supplier)}
        actions={<Actions slug={slug} supplier={supplier} onOpen={setOpen} />}
      />
      <div className="flex flex-col gap-8">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatTile
            icon={WalletIcon}
            isHero
            label="Balance"
            value={formatInr(Math.abs(supplier.balanceDueMinor))}
            detail={balanceText(supplier.balanceDueMinor)}
          />
          <StatTile label="Credit terms" value={supplier.creditTermsDays === 0 ? "On delivery" : `${supplier.creditTermsDays} days`} />
          <StatTile label="Opening balance" value={formatInr(supplier.openingBalanceMinor)} />
        </div>
        <section aria-labelledby="ledger-heading">
          <SectionHeader
            id="ledger-heading"
            title="Ledger"
            description="Bills (+) raise what you owe; payments and returns (−) lower it. Newest first."
            actions={
              <LinkButton href={`/purchases?supplierId=${supplier.id}`} variant="ghost" size="sm">
                All purchases
              </LinkButton>
            }
          />
          <Ledger slug={slug} supplierId={supplier.id} entries={data.entries} />
        </section>
      </div>
      <PaySupplierDialog slug={slug} supplier={supplier} isOpen={open === "pay"} onClose={close} />
      <SupplierTermsDialog key={supplier.id} slug={slug} supplier={supplier} isOpen={open === "terms"} onClose={close} />
      <DeleteSupplierDialog slug={slug} supplier={supplier} isOpen={open === "delete"} onClose={close} />
    </div>
  );
}
