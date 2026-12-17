"use client";

import Link from "next/link";
import type { Customer, LedgerEntry } from "@/api/retail.types";
import { BillsIcon, WalletIcon } from "@/assets/icons";
import { Badge, EmptyState, ErrorState, PageHeader, SectionHeader, Spinner, StatTile, Table, TableCell, TableRow } from "@/components/ui";
import { useCustomerLedger } from "@/hooks/use-customers";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";
import { RecordPayment } from "./RecordPayment";

/*
  One customer: what they owe, a form to record money they pay back, and the ledger — bills taken on
  credit (+) and payments received (−), newest first.
*/

const MODE_LABEL: Record<string, string> = { cash: "Cash", upi: "UPI", card: "Card" };
const COLUMNS = [{ label: "Date" }, { label: "What" }, { label: "Amount", isNumeric: true }];

const dateText = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function What({ entry }: { entry: LedgerEntry }) {
  if (entry.kind === "payment") {
    return (
      <span>
        Paid by {MODE_LABEL[entry.label] ?? entry.label}
        {entry.reference ? <span className="text-subtle"> · {entry.reference}</span> : null}
      </span>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span>
        Credit on{" "}
        <Link href={`/bills/${entry.id}`} className="font-medium text-accent underline underline-offset-4 hover:no-underline">
          {entry.label}
        </Link>
      </span>
      {entry.isCancelled ? <Badge>Cancelled</Badge> : null}
    </span>
  );
}

function Ledger({ entries }: { entries: LedgerEntry[] }) {
  if (entries.length === 0) {
    return (
      <EmptyState title="No credit yet" icon={BillsIcon}>
        Bills this customer takes on credit, and payments they make, appear here.
      </EmptyState>
    );
  }
  return (
    <Table caption="Credit ledger" columns={COLUMNS}>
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
        </TableRow>
      ))}
    </Table>
  );
}

const subtitle = (c: Customer) => [c.name ? c.phone : null, c.gstin ? `GSTIN ${c.gstin}` : null].filter(Boolean).join(" · ") || undefined;

export function CustomerDetail({ slug, id }: { slug: string; id: string }) {
  const { data, error, isPending } = useCustomerLedger(slug, id);
  if (isPending) return <Spinner label="Loading the customer" />;
  if (error || !data) return <ErrorState message={error?.message ?? "Not found"} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  const { customer } = data;
  return (
    <div>
      <PageHeader title={customer.name || customer.phone} back={{ href: "/customers", label: "Customers" }} description={subtitle(customer)} />
      <div className="flex max-w-3xl flex-col gap-10">
        <div className="grid gap-6 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
          <StatTile
            icon={WalletIcon}
            isHero
            label="Owes"
            value={formatInr(customer.creditDueMinor)}
            detail={customer.creditDueMinor > 0 ? "Credit (udhar) not yet paid" : "Nothing due"}
            className="self-start"
          />
          {customer.creditDueMinor > 0 ? <RecordPayment slug={slug} customer={customer} /> : null}
        </div>
        <section aria-labelledby="ledger-heading">
          <SectionHeader id="ledger-heading" title="Credit ledger" description="Credit taken on bills (+) and payments received (−), newest first." />
          <Ledger entries={data.entries} />
        </section>
      </div>
    </div>
  );
}
