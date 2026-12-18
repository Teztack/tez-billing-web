"use client";

import Link from "next/link";
import { useState } from "react";
import type { Supplier, SupplierLedgerEntry } from "@/api/admin/purchases.api";
import { BillsIcon, PlusIcon, WalletIcon } from "@/assets/icons";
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
import { useSupplierLedger, useVoidSupplierPayment } from "@/hooks/use-purchases";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";
import { ManageSupplier } from "./ManageSupplier";
import { PaySupplier } from "./PaySupplier";
import { balanceText, dateText, payModeLabel, signedInr } from "./purchase-labels";

/*
  One supplier: what you owe them, a form to record a payment, and the ledger — opening balance,
  purchase bills (+), payments and returns (−), newest first, with the balance after each.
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

function VoidPanel({ slug, supplierId, entry, onDone }: { slug: string; supplierId: string; entry: SupplierLedgerEntry; onDone: () => void }) {
  const voiding = useVoidSupplierPayment(slug, supplierId);
  const [reason, setReason] = useState("");
  return (
    <Card
      as="section"
      title={`Void the payment of ${formatInr(-entry.amountMinor)}?`}
      description="The bills it settled open again, and you owe that amount again."
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <TextInput className="flex-1" label="Reason" value={reason} onChange={setReason} error={voiding.error?.message} placeholder="e.g. Cheque bounced" />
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
      {voiding ? <VoidPanel slug={slug} supplierId={supplierId} entry={voiding} onDone={() => setVoiding(null)} /> : null}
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

export function SupplierDetail({ slug, id }: { slug: string; id: string }) {
  const { data, error, isPending } = useSupplierLedger(slug, id);
  if (isPending) return <Spinner label="Loading the supplier" />;
  if (error || !data) return <ErrorState message={error?.message ?? "Not found"} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  const { supplier } = data;
  return (
    <div>
      <PageHeader
        title={supplier.name}
        back={{ href: "/suppliers", label: "Suppliers" }}
        description={supplier.isArchived ? <Badge>Archived</Badge> : subtitle(supplier)}
        actions={
          <LinkButton href={`/purchases/new?supplier=${supplier.id}`} icon={PlusIcon}>
            New purchase
          </LinkButton>
        }
      />
      <div className="flex max-w-4xl flex-col gap-10">
        <div className="grid gap-6 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
          <StatTile
            icon={WalletIcon}
            isHero
            label="Balance"
            value={formatInr(Math.abs(supplier.balanceDueMinor))}
            detail={balanceText(supplier.balanceDueMinor)}
            className="self-start"
          />
          <PaySupplier slug={slug} supplier={supplier} />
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
        <ManageSupplier key={supplier.id} slug={slug} supplier={supplier} />
      </div>
    </div>
  );
}
