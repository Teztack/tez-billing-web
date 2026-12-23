"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { DebitNote, Purchase } from "@/api/admin/purchases.api";
import { BarcodeIcon, DeleteIcon, ReturnsIcon } from "@/assets/icons";
import {
  Button,
  Card,
  ConfirmDialog,
  ErrorState,
  LinkButton,
  Menu,
  PageHeader,
  SectionHeader,
  Spinner,
  StatusBadge,
  Table,
  TableCell,
  TableRow,
  TextInput,
  useToast,
  type MenuItem,
} from "@/components/ui";
import { useCancelPurchase, useDebitNotes, usePurchase } from "@/hooks/use-purchases";
import { ApiError } from "@/lib/api-client";
import { formatInr, formatPercent } from "@/lib/retail";
import { dateText } from "./purchase-labels";
import { returnableLines, ReturnGoodsDialog } from "./ReturnGoods";

/*
  One purchase: the supplier's bill as entered (lines with landed cost and GST), its totals and goods returned
  against it. "Return goods" opens a dialog; cancelling (only while nothing was returned) is in the more menu
  and asks for a reason first.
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

function CancelDialog({ slug, id, isOpen, onClose }: { slug: string; id: string; isOpen: boolean; onClose: () => void }) {
  const cancel = useCancelPurchase(slug, id);
  const toast = useToast();
  const [reason, setReason] = useState("");
  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Cancel this purchase?"
      description="Entered by mistake? Stock, costs and the supplier's balance are put back. The entry stays, marked cancelled."
      confirmLabel={cancel.isPending ? "Cancelling…" : "Cancel purchase"}
      cancelLabel="Keep it"
      isConfirmDisabled={reason.trim().length < MIN_REASON}
      isLoading={cancel.isPending}
      error={cancel.error?.message}
      onConfirm={() =>
        cancel.mutate(reason.trim(), {
          onSuccess: () => {
            onClose();
            toast("Purchase cancelled");
          },
        })
      }
    >
      <TextInput label="Reason for cancelling" value={reason} onChange={setReason} />
    </ConfirmDialog>
  );
}

type Open = "return" | "cancel" | null;

/** Labels, return and cancel: only on a saved purchase; cancelling only while nothing has gone back. */
function Actions({ purchase, notes, onOpen }: { purchase: Purchase; notes: DebitNote[] | undefined; onOpen: (o: Open) => void }) {
  if (purchase.status !== "final") return null;
  const canCancel = notes !== undefined && notes.length === 0;
  const more: MenuItem[] = canCancel ? [{ label: "Cancel purchase", icon: DeleteIcon, isDanger: true, onSelect: () => onOpen("cancel") }] : [];
  return (
    <>
      <LinkButton href={`/stock/labels?purchase=${purchase.id}`} variant="secondary" icon={BarcodeIcon}>
        Print labels
      </LinkButton>
      {returnableLines(purchase).length > 0 ? (
        <Button variant="secondary" icon={ReturnsIcon} onPress={() => onOpen("return")}>
          Return goods
        </Button>
      ) : null}
      {more.length > 0 ? <Menu label="More actions for this purchase" items={more} /> : null}
    </>
  );
}

function Header({ purchase, actions }: { purchase: Purchase; actions: ReactNode }) {
  const isFinal = purchase.status === "final";
  return (
    <PageHeader
      title={purchase.number}
      back={{ href: "/purchases", label: "Purchases" }}
      actions={actions}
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

export function PurchaseDetail({ slug, id }: { slug: string; id: string }) {
  const { data, error, isPending } = usePurchase(slug, id);
  const notes = useDebitNotes(slug, id);
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  if (isPending) return <Spinner label="Loading the purchase" />;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  return (
    <div>
      <Header purchase={data} actions={<Actions purchase={data} notes={notes.data} onOpen={setOpen} />} />
      <div className="flex flex-col gap-8">
        {data.cancelReason ? <ErrorState message={`Cancelled: ${data.cancelReason}`} /> : null}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Lines purchase={data} />
          <TotalsCard purchase={data} />
        </div>
        <Returns notes={notes.data ?? []} />
      </div>
      {data.status === "final" ? (
        <>
          <ReturnGoodsDialog slug={slug} purchase={data} isOpen={open === "return"} onClose={close} />
          <CancelDialog slug={slug} id={data.id} isOpen={open === "cancel"} onClose={close} />
        </>
      ) : null}
    </div>
  );
}
