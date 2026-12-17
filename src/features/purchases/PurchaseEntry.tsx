"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Supplier } from "@/api/admin/purchases.api";
import { PlusIcon, StockIcon } from "@/assets/icons";
import { Button, Card, ErrorState, LinkButton, PageHeader, Segmented, Select, Spinner, TextInput } from "@/components/ui";
import { ItemSearch } from "@/features/shared/ItemSearch";
import { useStoreSettings } from "@/hooks/use-billing";
import { useCreatePurchase, useSuppliers } from "@/hooks/use-purchases";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";
import { PAY_MODES, todayIso } from "./purchase-labels";
import { addItem, preview, problemsOf, toPurchaseInput, type EntryHeader, type EntryLine } from "./purchase-entry-state";
import { PurchaseLinesTable } from "./PurchaseLinesTable";

/*
  Enter a supplier's bill: who and which bill, the items (scan or search), then totals and anything paid
  now. Saving adds the stock, averages each item's cost, and adds the unpaid part to what you owe.
*/

const SUPPLIER_PAGE = 100;

function SupplierPicker({ suppliers, header, onChange }: { suppliers: Supplier[]; header: EntryHeader; onChange: (patch: Partial<EntryHeader>) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Select label="Supplier" value={header.supplierId} onChange={(supplierId) => onChange({ supplierId })} isRequired>
        <option value="">Choose…</option>
        {suppliers.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </Select>
      <TextInput label="Supplier's invoice number" value={header.invoiceNumber} onChange={(invoiceNumber) => onChange({ invoiceNumber })} isRequired />
      <TextInput label="Bill date" type="date" value={header.invoiceDate} onChange={(invoiceDate) => onChange({ invoiceDate })} isRequired />
    </div>
  );
}

function Totals({ lines, header, taxLabel }: { lines: EntryLine[]; header: EntryHeader; taxLabel: string }) {
  const p = preview(lines, header.otherCharges);
  const rows: Array<[string, string]> = [
    [`Taxable value (${p.pieces} pieces)`, formatInr(p.taxableMinor)],
    [taxLabel, p.gstMinor === null ? "Worked out on save" : formatInr(p.gstMinor)],
    ["Other charges", formatInr(p.otherChargesMinor)],
  ];
  return (
    <dl className="flex flex-col gap-2 text-sm">
      {rows.map(([term, value]) => (
        <div key={term} className="flex justify-between gap-4">
          <dt className="text-muted">{term}</dt>
          <dd className="tabular-nums text-fg">{value}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-4 border-t border-line pt-2 text-base font-semibold">
        <dt>Bill total</dt>
        <dd className="tabular-nums">{p.totalMinor === null ? "—" : formatInr(p.totalMinor)}</dd>
      </div>
    </dl>
  );
}

function PaymentFields({ header, onChange }: { header: EntryHeader; onChange: (patch: Partial<EntryHeader>) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <TextInput
        label="Other charges (₹, optional)"
        inputMode="decimal"
        value={header.otherCharges}
        onChange={(otherCharges) => onChange({ otherCharges })}
        hint="Freight, packing: added to the items' cost"
      />
      <TextInput
        label="Paid now (₹, optional)"
        inputMode="decimal"
        value={header.paid}
        onChange={(paid) => onChange({ paid })}
        hint="The rest is added to what you owe"
      />
      {header.paid.trim() ? (
        <>
          <Segmented label="Paid by" options={PAY_MODES} value={header.payMode} onChange={(payMode) => onChange({ payMode })} />
          <TextInput
            label="Payment reference (optional)"
            value={header.payReference}
            onChange={(payReference) => onChange({ payReference })}
            placeholder="UTR or cheque number"
          />
        </>
      ) : null}
      <TextInput label="Notes (optional)" value={header.notes} onChange={(notes) => onChange({ notes })} />
    </div>
  );
}

function useEntry(initialSupplierId: string) {
  const [header, setHeader] = useState<EntryHeader>({
    supplierId: initialSupplierId,
    invoiceNumber: "",
    invoiceDate: todayIso(),
    otherCharges: "",
    paid: "",
    payMode: "bank",
    payReference: "",
    notes: "",
  });
  const [lines, setLines] = useState<EntryLine[]>([]);
  return {
    header,
    lines,
    patchHeader: (patch: Partial<EntryHeader>) => setHeader((h) => ({ ...h, ...patch })),
    add: (item: Parameters<typeof addItem>[1]) => setLines((ls) => addItem(ls, item)),
    patchLine: (index: number, patch: Partial<EntryLine>) => setLines((ls) => ls.map((l, i) => (i === index ? { ...l, ...patch } : l))),
    remove: (index: number) => setLines((ls) => ls.filter((_, i) => i !== index)),
  };
}

/** Totals, what is still missing, and the save button. */
function SaveSection({ slug, entry, isInterState }: { slug: string; entry: ReturnType<typeof useEntry>; isInterState: boolean }) {
  const router = useRouter();
  const create = useCreatePurchase(slug);
  const [key] = useState(() => crypto.randomUUID());
  const [isTried, setIsTried] = useState(false);
  const problems = problemsOf(entry.header, entry.lines);

  function save() {
    setIsTried(true);
    if (problems.length > 0) return;
    create.mutate({ input: toPurchaseInput(entry.header, entry.lines), idempotencyKey: key }, { onSuccess: (p) => router.push(`/purchases/${p.id}`) });
  }

  const error = create.error instanceof ApiError ? create.error : null;
  return (
    <div className="flex flex-col gap-5">
      <Totals lines={entry.lines} header={entry.header} taxLabel={isInterState ? "IGST" : "CGST + SGST"} />
      {isTried && problems.length > 0 ? <ErrorState message={problems.join(" ")} /> : null}
      {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
      <Button icon={StockIcon} isFullWidth isLoading={create.isPending} onPress={save}>
        {create.isPending ? "Saving…" : "Save purchase"}
      </Button>
    </div>
  );
}

function EntryForm({ slug, suppliers, initialSupplierId }: { slug: string; suppliers: Supplier[]; initialSupplierId: string }) {
  const store = useStoreSettings(slug);
  const entry = useEntry(initialSupplierId);
  const supplierState = suppliers.find((s) => s.id === entry.header.supplierId)?.stateCode;
  const storeState = store.data?.stateCode;
  const isInterState = Boolean(supplierState && storeState && supplierState !== storeState);
  return (
    <div className="flex flex-col gap-6">
      <Card as="section" title="Supplier's bill">
        <SupplierPicker suppliers={suppliers} header={entry.header} onChange={entry.patchHeader} />
      </Card>
      <Card as="section" title="Items" description="Scan each item's barcode or search by name, style code or SKU.">
        <div className="flex flex-col gap-4">
          <ItemSearch slug={slug} onAdd={entry.add} />
          {entry.lines.length > 0 ? <PurchaseLinesTable lines={entry.lines} onChange={entry.patchLine} onRemove={entry.remove} /> : null}
        </div>
      </Card>
      <Card as="section" title="Totals and payment">
        <div className="grid gap-8 md:grid-cols-2">
          <PaymentFields header={entry.header} onChange={entry.patchHeader} />
          <SaveSection slug={slug} entry={entry} isInterState={isInterState} />
        </div>
      </Card>
    </div>
  );
}

export function PurchaseEntry({ slug, initialSupplierId }: { slug: string; initialSupplierId: string }) {
  const suppliers = useSuppliers(slug, { pageSize: SUPPLIER_PAGE });
  if (suppliers.isPending) return <Spinner label="Loading suppliers" />;
  if (suppliers.error)
    return <ErrorState message={suppliers.error.message} requestId={suppliers.error instanceof ApiError ? suppliers.error.requestId : undefined} />;
  const list = suppliers.data.data;
  return (
    <div>
      <PageHeader
        title="New purchase"
        back={{ href: "/purchases", label: "Purchases" }}
        description="Type in a supplier's bill. Stock and costs update when you save."
      />
      {list.length === 0 ? (
        <Card as="section" title="Add a supplier first" description="Purchases are entered against a supplier.">
          <LinkButton href="/suppliers/new" icon={PlusIcon}>
            Add a supplier
          </LinkButton>
        </Card>
      ) : (
        <EntryForm slug={slug} suppliers={list} initialSupplierId={initialSupplierId} />
      )}
    </div>
  );
}
