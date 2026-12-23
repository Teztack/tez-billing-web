"use client";

import Link from "next/link";
import { useState } from "react";
import type { Customer, LedgerEntry } from "@/api/retail.types";
import { Archive, ArchiveRestore, BillsIcon, DeleteIcon, Pencil, PrintIcon, WalletIcon } from "@/assets/icons";
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LinkButton,
  Menu,
  PageHeader,
  SectionHeader,
  Spinner,
  StatTile,
  Table,
  TableCell,
  TableRow,
  TextInput,
  useToast,
  type MenuItem,
} from "@/components/ui";
import { useMe } from "@/hooks/use-billing";
import { useCustomerLedger, useUpdateCustomer, useVoidCustomerPayment } from "@/hooks/use-customers";
import { ApiError } from "@/lib/api-client";
import { canManage, formatInr } from "@/lib/retail";
import { DeleteCustomerDialog, EditCustomerDialog } from "./ManageCustomer";
import { RecordPaymentDialog } from "./RecordPayment";

/*
  One customer: what they owe (or have paid ahead), their credit limit and opening balance, and the ledger —
  opening balance, bills on credit (+), payments (−) with receipts. "Record payment" opens a dialog. Owners and
  managers also edit (a dialog), archive or delete (the more menu), and void a payment entered by mistake.
*/

const MODE_LABEL: Record<string, string> = { cash: "Cash", upi: "UPI", card: "Card" };
const MIN_REASON = 3;
const linkClass = "font-medium text-accent underline underline-offset-4 hover:no-underline";

const dateText = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function What({ entry }: { entry: LedgerEntry }) {
  if (entry.kind === "opening") return <span>Opening balance (old udhar)</span>;
  if (entry.kind === "payment") {
    return (
      <span className="flex flex-wrap items-center gap-2">
        <span>
          Paid by {MODE_LABEL[entry.label] ?? entry.label}
          {entry.receiptNumber ? <span className="text-subtle"> · {entry.receiptNumber}</span> : null}
          {entry.reference ? <span className="text-subtle"> · {entry.reference}</span> : null}
        </span>
        {entry.isCancelled ? <Badge>Voided: {entry.voidReason}</Badge> : null}
      </span>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span>
        Credit on{" "}
        <Link href={`/bills/${entry.id}`} className={linkClass}>
          {entry.label}
        </Link>
      </span>
      {entry.isCancelled ? <Badge>Cancelled</Badge> : null}
    </span>
  );
}

function VoidDialog({ slug, customerId, entry, onClose }: { slug: string; customerId: string; entry: LedgerEntry | null; onClose: () => void }) {
  const voiding = useVoidCustomerPayment(slug, customerId);
  const toast = useToast();
  const [reason, setReason] = useState("");
  return (
    <ConfirmDialog
      isOpen={entry !== null}
      onClose={onClose}
      title={entry ? `Void the payment of ${formatInr(-entry.amountMinor)}?` : ""}
      description="It stays on the ledger, struck through, and the customer owes that amount again."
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
      <TextInput label="Reason" value={reason} onChange={setReason} placeholder="e.g. UPI payment failed" />
    </ConfirmDialog>
  );
}

function EntryActions({ entry, customerId, canVoid, onVoid }: { entry: LedgerEntry; customerId: string; canVoid: boolean; onVoid: () => void }) {
  if (entry.kind !== "payment" || entry.isCancelled) return null;
  return (
    <span className="flex justify-end gap-1">
      <LinkButton href={`/customers/${customerId}/receipts/${entry.id}`} variant="ghost" size="sm" icon={PrintIcon}>
        Receipt
      </LinkButton>
      {canVoid ? (
        <Button variant="ghost" size="sm" onPress={onVoid}>
          Void
        </Button>
      ) : null}
    </span>
  );
}

function Ledger({ slug, customer, entries, canVoid }: { slug: string; customer: Customer; entries: LedgerEntry[]; canVoid: boolean }) {
  const [voiding, setVoiding] = useState<LedgerEntry | null>(null);
  if (entries.length === 0) {
    return (
      <EmptyState title="No credit yet" icon={BillsIcon}>
        Bills this customer takes on credit, and payments they make, appear here.
      </EmptyState>
    );
  }
  const columns = [{ label: "Date" }, { label: "What" }, { label: "Amount", isNumeric: true }, { label: "Actions", isLabelHidden: true }];
  return (
    <div className="flex flex-col gap-4">
      <VoidDialog slug={slug} customerId={customer.id} entry={voiding} onClose={() => setVoiding(null)} />
      <Table caption="Credit ledger" columns={columns}>
        {entries.map((e) => (
          <TableRow key={`${e.kind}-${e.id}`}>
            <TableCell isMuted className="whitespace-nowrap">
              {dateText(e.at)}
            </TableCell>
            <TableCell>
              <What entry={e} />
            </TableCell>
            <TableCell isNumeric className={e.isCancelled ? "text-subtle line-through" : undefined}>
              {e.amountMinor > 0 ? `+${formatInr(e.amountMinor)}` : `−${formatInr(-e.amountMinor)}`}
            </TableCell>
            <TableCell className="py-1">
              <EntryActions entry={e} customerId={customer.id} canVoid={canVoid} onVoid={() => setVoiding(e)} />
            </TableCell>
          </TableRow>
        ))}
      </Table>
    </div>
  );
}

const subtitle = (c: Customer) => [c.name ? c.phone : null, c.gstin ? `GSTIN ${c.gstin}` : null].filter(Boolean).join(" · ") || undefined;

function Tiles({ customer }: { customer: Customer }) {
  const isAdvance = customer.creditDueMinor < 0;
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <StatTile
        icon={WalletIcon}
        isHero
        label={isAdvance ? "Advance paid" : "Owes"}
        value={formatInr(Math.abs(customer.creditDueMinor))}
        detail={customer.creditDueMinor === 0 ? "Nothing due" : undefined}
      />
      <StatTile label="Credit limit" value={customer.creditLimitMinor > 0 ? formatInr(customer.creditLimitMinor) : "No limit"} />
      <StatTile label="Opening balance" value={formatInr(customer.openingBalanceMinor)} detail="Udhar from the old book" />
    </div>
  );
}

type Open = "pay" | "edit" | "delete" | null;

function Actions({ slug, customer, isManager, onOpen }: { slug: string; customer: Customer; isManager: boolean; onOpen: (o: Open) => void }) {
  const update = useUpdateCustomer(slug, customer.id);
  const toast = useToast();
  const archive = () =>
    update.mutate({ isArchived: !customer.isArchived }, { onSuccess: () => toast(customer.isArchived ? "Customer restored" : "Customer archived") });
  const more: MenuItem[] = [
    { label: customer.isArchived ? "Restore" : "Archive", icon: customer.isArchived ? ArchiveRestore : Archive, onSelect: archive },
    { label: "Delete", icon: DeleteIcon, isDanger: true, onSelect: () => onOpen("delete") },
  ];
  return (
    <>
      {isManager ? (
        <Button variant="secondary" icon={Pencil} onPress={() => onOpen("edit")}>
          Edit
        </Button>
      ) : null}
      <Button icon={WalletIcon} onPress={() => onOpen("pay")}>
        Record payment
      </Button>
      {isManager ? <Menu label="More actions for this customer" items={more} /> : null}
    </>
  );
}

export function CustomerDetail({ slug, id }: { slug: string; id: string }) {
  const { data, error, isPending } = useCustomerLedger(slug, id);
  const me = useMe(slug);
  const isManager = canManage(me.data?.role);
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  if (isPending) return <Spinner label="Loading the customer" />;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  const { customer } = data;
  return (
    <div>
      <PageHeader
        title={customer.name || customer.phone}
        back={{ href: "/customers", label: "Customers" }}
        description={customer.isArchived ? <Badge>Archived</Badge> : subtitle(customer)}
        actions={<Actions slug={slug} customer={customer} isManager={isManager} onOpen={setOpen} />}
      />
      <div className="flex flex-col gap-8">
        <Tiles customer={customer} />
        <section aria-labelledby="ledger-heading">
          <SectionHeader id="ledger-heading" title="Credit ledger" description="Udhar taken (+) and payments received (−), newest first." />
          <Ledger slug={slug} customer={customer} entries={data.entries} canVoid={isManager} />
        </section>
      </div>
      <RecordPaymentDialog slug={slug} customer={customer} isOpen={open === "pay"} onClose={close} />
      {isManager ? (
        <>
          <EditCustomerDialog key={customer.id} slug={slug} customer={customer} isOpen={open === "edit"} onClose={close} />
          <DeleteCustomerDialog slug={slug} customer={customer} isOpen={open === "delete"} onClose={close} />
        </>
      ) : null}
    </div>
  );
}
