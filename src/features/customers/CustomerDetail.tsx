"use client";

import Link from "next/link";
import { useState } from "react";
import type { Customer, LedgerEntry } from "@/api/retail.types";
import { BillsIcon, PrintIcon, WalletIcon } from "@/assets/icons";
import {
  Badge,
  Button,
  Card,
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
} from "@/components/ui";
import { useMe } from "@/hooks/use-billing";
import { useCustomerLedger, useVoidCustomerPayment } from "@/hooks/use-customers";
import { ApiError } from "@/lib/api-client";
import { canManage, formatInr } from "@/lib/retail";
import { ManageCustomer } from "./ManageCustomer";
import { RecordPayment } from "./RecordPayment";

/*
  One customer: what they owe (or have paid ahead), their credit limit, a form to record money they pay,
  and the ledger — opening balance, bills on credit (+), payments (−) with receipts. Owners and managers
  also edit the limit and opening balance, archive or delete, and void a payment entered by mistake.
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

function VoidPanel({ slug, customerId, entry, onDone }: { slug: string; customerId: string; entry: LedgerEntry; onDone: () => void }) {
  const voiding = useVoidCustomerPayment(slug, customerId);
  const [reason, setReason] = useState("");
  return (
    <Card
      as="section"
      title={`Void the payment of ${formatInr(-entry.amountMinor)}?`}
      description="It stays on the ledger, struck through, and the customer owes that amount again."
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <TextInput className="flex-1" label="Reason" value={reason} onChange={setReason} error={voiding.error?.message} placeholder="e.g. UPI payment failed" />
        <div className="flex gap-2">
          <Button variant="secondary" onPress={onDone}>
            Keep it
          </Button>
          <Button
            variant="danger"
            isDisabled={reason.trim().length < MIN_REASON}
            isLoading={voiding.isPending}
            onPress={() => voiding.mutate({ paymentId: entry.id, reason: reason.trim() }, { onSuccess: onDone })}
          >
            Void payment
          </Button>
        </div>
      </div>
    </Card>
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
      {voiding ? <VoidPanel slug={slug} customerId={customer.id} entry={voiding} onDone={() => setVoiding(null)} /> : null}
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

function Balance({ customer }: { customer: Customer }) {
  const isAdvance = customer.creditDueMinor < 0;
  const limit = customer.creditLimitMinor > 0 ? `Credit limit ${formatInr(customer.creditLimitMinor)}` : "No credit limit";
  return (
    <StatTile
      icon={WalletIcon}
      isHero
      label={isAdvance ? "Advance paid" : "Owes"}
      value={formatInr(Math.abs(customer.creditDueMinor))}
      detail={customer.creditDueMinor === 0 ? `Nothing due · ${limit}` : limit}
      className="self-start"
    />
  );
}

export function CustomerDetail({ slug, id }: { slug: string; id: string }) {
  const { data, error, isPending } = useCustomerLedger(slug, id);
  const me = useMe(slug);
  const isManager = canManage(me.data?.role);
  if (isPending) return <Spinner label="Loading the customer" />;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  const { customer } = data;
  return (
    <div>
      <PageHeader
        title={customer.name || customer.phone}
        back={{ href: "/customers", label: "Customers" }}
        description={customer.isArchived ? <Badge>Archived</Badge> : subtitle(customer)}
      />
      <div className="flex max-w-4xl flex-col gap-10">
        <div className="grid gap-6 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
          <Balance customer={customer} />
          <RecordPayment slug={slug} customer={customer} />
        </div>
        <section aria-labelledby="ledger-heading">
          <SectionHeader id="ledger-heading" title="Credit ledger" description="Udhar taken (+) and payments received (−), newest first." />
          <Ledger slug={slug} customer={customer} entries={data.entries} canVoid={isManager} />
        </section>
        {isManager ? <ManageCustomer key={customer.id} slug={slug} customer={customer} /> : null}
      </div>
    </div>
  );
}
