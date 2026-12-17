"use client";

import Link from "next/link";
import type { CreditNote } from "@/api/account/returns.api";
import type { StoreSettings } from "@/api/retail.types";
import { PrintIcon } from "@/assets/icons";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, ErrorState, Spinner } from "@/components/ui";
import { useStoreSettings } from "@/hooks/use-billing";
import { useCreditNote } from "@/hooks/use-returns";
import { formatInr } from "@/lib/retail";
import { REFUND_LABEL, reasonLabel } from "./return-labels";

/*
  A GST credit note: the store, the number and date, the original invoice, the
  tax reversed, and — for exchanges — the balance left to spend, with a button
  that opens billing with this credit note applied.
*/

function Row({ label, value, isStrong }: { label: string; value: string; isStrong?: boolean }) {
  return (
    <div className={`flex justify-between ${isStrong ? "border-t border-line pt-1.5 text-sm font-bold text-fg" : "text-muted"}`}>
      <dt>{label}</dt>
      <dd className={isStrong ? "" : "text-fg"}>{value}</dd>
    </div>
  );
}

function CreditNoteDocument({ note, store, storeName }: { note: CreditNote; store: StoreSettings; storeName: string }) {
  const tax =
    note.igstMinor > 0
      ? [["IGST", note.igstMinor] as const]
      : ([
          ["CGST", note.cgstMinor],
          ["SGST", note.sgstMinor],
        ] as const);
  return (
    <article aria-label={`Credit note ${note.number}`} className="invoice flex flex-col gap-4 rounded-card border border-line bg-surface p-6 text-fg shadow-sm">
      <div>
        <p className="text-2xl font-bold tracking-tight">CREDIT NOTE</p>
        <p className="text-xs text-muted">
          No. <span className="font-medium text-fg">{note.number}</span> ·{" "}
          {new Date(note.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
        </p>
      </div>
      <div className="text-xs">
        <p className="font-semibold">{store.legalName || storeName}</p>
        <p className="text-muted">{store.gstin ? `GSTIN ${store.gstin}` : "GSTIN not set"}</p>
      </div>
      <p className="text-xs text-muted">
        Reason: {reasonLabel(note.reason)} · Given back as: {REFUND_LABEL[note.refundMode]} · {note.lines?.reduce((a, l) => a + l.qty, 0) ?? 0} piece(s)
      </p>
      <dl className="ml-auto flex w-full max-w-64 flex-col gap-1 text-xs">
        <Row label="Taxable value" value={formatInr(note.taxableMinor)} />
        {tax.map(([label, v]) => (
          <Row key={label} label={label} value={formatInr(v)} />
        ))}
        <Row label="Total credited" value={formatInr(note.totalMinor)} isStrong />
        {note.refundMode === "credit_note" ? <Row label="Balance left to spend" value={formatInr(note.balanceMinor)} /> : null}
      </dl>
      {note.notes ? <p className="text-xs text-muted">Note: {note.notes}</p> : null}
    </article>
  );
}

export function CreditNoteScreen({ slug, id, storeName }: { slug: string; id: string; storeName: string }) {
  const note = useCreditNote(slug, id);
  const store = useStoreSettings(slug);
  if (note.isPending || store.isPending) return <Spinner label="Loading the credit note" />;
  if (!note.data || !store.data) return <ErrorState message={(note.error ?? store.error)?.message ?? "Not found"} />;
  const actions = (
    <>
      <Button variant="secondary" onPress={() => window.print()}>
        <PrintIcon aria-hidden="true" /> Print
      </Button>
      {note.data.balanceMinor > 0 ? (
        <Link
          href={`/pos?creditNote=${encodeURIComponent(note.data.number)}`}
          className="inline-flex min-h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-accent-fg hover:bg-accent/90"
        >
          Use for exchange
        </Link>
      ) : null}
    </>
  );
  return (
    <div className="paper-a4">
      <PageHeader
        title={note.data.number}
        description={`Credit note · ${formatInr(note.data.totalMinor)}`}
        crumbs={[{ label: "Returns", href: "/returns" }, { label: note.data.number }]}
        actions={actions}
      />
      <div className="mx-auto max-w-3xl">
        <CreditNoteDocument note={note.data} store={store.data} storeName={storeName} />
      </div>
    </div>
  );
}
