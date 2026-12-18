"use client";

import Link from "next/link";
import { useState } from "react";
import type { DebitNote, Purchase } from "@/api/admin/purchases.api";
import { BarcodeIcon, DeleteIcon } from "@/assets/icons";
import { Button, Card, ErrorState, LinkButton, PageHeader, SectionHeader, Spinner, StatusBadge, Table, TableCell, TableRow, TextInput } from "@/components/ui";
import { useCancelPurchase, useDebitNotes, usePurchase } from "@/hooks/use-purchases";
import { ApiError } from "@/lib/api-client";
import { formatInr, formatPercent } from "@/lib/retail";
import { dateText } from "./purchase-labels";
import { ReturnGoods } from "./ReturnGoods";

/*
  One purchase: the supplier's bill as entered (lines with landed cost and GST), its totals, goods
  returned against it, and — while nothing was returned — cancelling it with a reason.
*/

const MIN_REASON = 3;
const LINE_COLUMNS = [
  { label: "Item" },
  { label: "Qty", isNumeric: true },
  { label: "Returned", isNumeric: true },
  { label: "Cost / piece", isNumeric: true },
  { label: "Landed cost", isNumeric: true },
  { label: "GST", isNumeric: true },
  { label: "Total", isNumeric: true },
];

function Lines({ purchase }: { purchase: Purchase }) {
  return (
    <Table caption="Items" columns={LINE_COLUMNS}>
      {purchase.lines.map((l) => (
        <TableRow key={l.position}>
          <TableCell>
            {l.description}
            <span className="block text-xs text-subtle">
              {l.sku} · HSN {l.hsnCode}
            </span>
          </TableCell>
          <TableCell isNumeric>{l.qty}</TableCell>
          <TableCell isNumeric isMuted>
            {l.returnedQty || "—"}
          </TableCell>
          <TableCell isNumeric>{formatInr(l.unitCostMinor)}</TableCell>
          <TableCell isNumeric isMuted>
            {formatInr(l.landedUnitCostMinor)}
          </TableCell>
          <TableCell isNumeric isMuted>
            {formatPercent(l.rateBp)}
          </TableCell>
          <TableCell isNumeric>{formatInr(l.totalMinor)}</TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

function TotalsCard({ purchase }: { purchase: Purchase }) {
  const tax: Array<[string, number]> = purchase.isInterState
    ? [["IGST", purchase.igstMinor]]
    : [
        ["CGST", purchase.cgstMinor],
        ["SGST", purchase.sgstMinor],
      ];
  const rows: Array<[string, number]> = [
    ["Taxable value", purchase.taxableMinor],
    ...tax,
    ["Other charges", purchase.otherChargesMinor],
    ["Round off", purchase.roundOffMinor],
  ];
  return (
    <Card as="section" title="Totals" className="self-start">
      <dl className="flex flex-col gap-2 text-sm">
        {rows.map(([term, value]) => (
          <div key={term} className="flex justify-between gap-4">
            <dt className="text-muted">{term}</dt>
            <dd className="tabular-nums">{formatInr(value)}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4 border-t border-line pt-2 text-base font-semibold">
          <dt>Bill total</dt>
          <dd className="tabular-nums">{formatInr(purchase.totalMinor)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Paid</dt>
          <dd className="tabular-nums">{formatInr(purchase.paidMinor)}</dd>
        </div>
        {purchase.returnedMinor > 0 ? (
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Returned (debit notes)</dt>
            <dd className="tabular-nums">{formatInr(purchase.returnedMinor)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-4 font-semibold">
          <dt>Still to pay</dt>
          <dd className="tabular-nums">{formatInr(purchase.outstandingMinor)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Due</dt>
          <dd>{dateText(purchase.dueDate)}</dd>
        </div>
      </dl>
    </Card>
  );
}

function Returns({ notes }: { notes: DebitNote[] }) {
  if (notes.length === 0) return null;
  return (
    <section aria-labelledby="returns-heading">
      <SectionHeader id="returns-heading" title="Returned to the supplier" />
      <Table caption="Debit notes" columns={[{ label: "Debit note" }, { label: "Date" }, { label: "Reason" }, { label: "Amount", isNumeric: true }]}>
        {notes.map((n) => (
          <TableRow key={n.id}>
            <TableCell className="font-medium">{n.number}</TableCell>
            <TableCell isMuted>{dateText(n.noteDate)}</TableCell>
            <TableCell>{n.reason}</TableCell>
            <TableCell isNumeric>{formatInr(n.totalMinor)}</TableCell>
          </TableRow>
        ))}
      </Table>
    </section>
  );
}

function CancelPurchase({ slug, id }: { slug: string; id: string }) {
  const cancel = useCancelPurchase(slug, id);
  const [reason, setReason] = useState("");
  return (
    <Card
      as="section"
      title="Cancel this purchase"
      description="Entered by mistake? Stock, costs and the supplier's balance are put back. The entry stays, marked cancelled."
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <TextInput className="flex-1" label="Reason for cancelling" value={reason} onChange={setReason} error={cancel.error?.message} />
        <Button
          variant="danger"
          icon={DeleteIcon}
          isDisabled={reason.trim().length < MIN_REASON}
          isLoading={cancel.isPending}
          onPress={() => cancel.mutate(reason.trim())}
        >
          {cancel.isPending ? "Cancelling…" : "Cancel purchase"}
        </Button>
      </div>
    </Card>
  );
}

function Header({ purchase }: { purchase: Purchase }) {
  const isFinal = purchase.status === "final";
  return (
    <PageHeader
      title={purchase.number}
      back={{ href: "/purchases", label: "Purchases" }}
      actions={
        isFinal ? (
          <LinkButton href={`/stock/labels?purchase=${purchase.id}`} variant="secondary" icon={BarcodeIcon}>
            Print labels
          </LinkButton>
        ) : undefined
      }
      description={
        <span className="flex flex-wrap items-center gap-2">
          <StatusBadge status={isFinal ? "active" : "closed"} label={isFinal ? "Saved" : "Cancelled"} />
          <Link href={`/suppliers/${purchase.supplierId}`} className="font-medium text-accent underline underline-offset-4 hover:no-underline">
            {purchase.supplierName}
          </Link>
          · bill {purchase.supplierInvoiceNumber} of {dateText(purchase.supplierInvoiceDate)}
        </span>
      }
    />
  );
}

/** Return and cancel: only on a saved purchase; cancelling only while nothing has gone back. */
function Actions({ slug, purchase, notes }: { slug: string; purchase: Purchase; notes: DebitNote[] | undefined }) {
  if (purchase.status !== "final") return null;
  return (
    <>
      <ReturnGoods slug={slug} purchase={purchase} />
      {notes && notes.length === 0 ? <CancelPurchase slug={slug} id={purchase.id} /> : null}
    </>
  );
}

export function PurchaseDetail({ slug, id }: { slug: string; id: string }) {
  const { data, error, isPending } = usePurchase(slug, id);
  const notes = useDebitNotes(slug, id);
  if (isPending) return <Spinner label="Loading the purchase" />;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  return (
    <div>
      <Header purchase={data} />
      <div className="flex flex-col gap-10">
        {data.cancelReason ? <ErrorState message={`Cancelled: ${data.cancelReason}`} /> : null}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Lines purchase={data} />
          <TotalsCard purchase={data} />
        </div>
        <Returns notes={notes.data ?? []} />
        <Actions slug={slug} purchase={data} notes={notes.data} />
      </div>
    </div>
  );
}
