"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { Supplier } from "@/api/admin/purchases.api";
import { PlusIcon, StockIcon } from "@/assets/icons";
import { Button, Combobox, EmptyState, ErrorState, FormSection, LinkButton, Modal, Segmented, Spinner, TextInput, useToast } from "@/components/ui";
import { ItemSearch } from "@/features/shared/ItemSearch";
import { useStoreSettings } from "@/hooks/use-billing";
import { useCreatePurchase, useSuppliers } from "@/hooks/use-purchases";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";
import { PAY_MODES, todayIso } from "./purchase-labels";
import { addItem, preview, problemsOf, toPurchaseInput, type EntryHeader, type EntryLine } from "./purchase-entry-state";
import { PurchaseLinesTable } from "./PurchaseLinesTable";
import { SupplierFormDialog } from "./SupplierForm";
import { lastUsed, remember } from "@/hooks/use-remembered";

/*
  Enter a supplier's bill in a sheet over the purchase list: who and which bill, the items (scan or search),
  then totals and anything paid now. The bill total and Save stay pinned at the bottom. Saving adds the stock,
  averages each item's cost, and adds the unpaid part to what you owe.
*/

const SUPPLIER_PAGE = 100;

function SupplierPicker({
  slug,
  suppliers,
  header,
  onChange,
}: {
  slug: string;
  suppliers: Supplier[];
  header: EntryHeader;
  onChange: (patch: Partial<EntryHeader>) => void;
}) {
  const [newName, setNewName] = useState<string | null>(null);
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Combobox
        label="Supplier"
        value={header.supplierId}
        options={suppliers.map((s) => ({ value: s.id, label: s.name, hint: s.gstin ?? s.phone ?? undefined }))}
        onChange={(supplierId) => onChange({ supplierId })}
        onCreate={setNewName}
        createLabel="Add supplier"
        isRequired
      />
      <SupplierFormDialog
        slug={slug}
        isOpen={newName !== null}
        initialName={newName ?? ""}
        onClose={() => setNewName(null)}
        onCreated={(s) => onChange({ supplierId: s.id })}
      />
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

const LAST = "purchase.last";

function useEntry(initialSupplierId: string) {
  // A new purchase starts with the last supplier and payment mode used on this computer
  const last = lastUsed<Partial<Pick<EntryHeader, "supplierId" | "payMode">>>(LAST, {});
  const [header, setHeader] = useState<EntryHeader>({
    supplierId: initialSupplierId || (last.supplierId ?? ""),
    invoiceNumber: "",
    invoiceDate: todayIso(),
    otherCharges: "",
    paid: "",
    payMode: last.payMode ?? "bank",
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

function useSave(slug: string, entry: ReturnType<typeof useEntry>) {
  const router = useRouter();
  const toast = useToast();
  const create = useCreatePurchase(slug);
  const [key] = useState(() => crypto.randomUUID());
  const [isTried, setIsTried] = useState(false);
  const problems = problemsOf(entry.header, entry.lines);
  function save() {
    setIsTried(true);
    if (problems.length > 0) return;
    create.mutate(
      { input: toPurchaseInput(entry.header, entry.lines), idempotencyKey: key },
      {
        onSuccess: (p) => {
          remember(LAST, { supplierId: entry.header.supplierId, payMode: entry.header.payMode });
          toast(`Purchase ${p.number} saved`, { action: { label: "Print labels", href: `/stock/labels?purchase=${p.id}` } });
          router.push(`/purchases/${p.id}`);
        },
      },
    );
  }
  return { save, create, shownProblems: isTried ? problems : [] };
}

function EntryFooter({ total, isSaving, onSave, onClose }: { total: number | null; isSaving: boolean; onSave: () => void; onClose: () => void }) {
  return (
    <>
      <p className="mr-auto text-sm text-muted">
        Bill total <span className="text-base font-semibold text-fg tabular-nums">{total === null ? "—" : formatInr(total)}</span>
      </p>
      <Button variant="secondary" onPress={onClose}>
        Cancel
      </Button>
      <Button icon={StockIcon} isLoading={isSaving} onPress={onSave}>
        {isSaving ? "Saving…" : "Save purchase"}
      </Button>
    </>
  );
}

/** IGST when the supplier is in another state than the store, else CGST + SGST. */
const taxLabelFor = (supplierState?: string | null, storeState?: string | null) =>
  supplierState && storeState && supplierState !== storeState ? "IGST" : "CGST + SGST";

function EntryForm({ slug, suppliers, initialSupplierId, onClose }: { slug: string; suppliers: Supplier[]; initialSupplierId: string; onClose: () => void }) {
  const store = useStoreSettings(slug);
  const entry = useEntry(initialSupplierId);
  const { save, create, shownProblems } = useSave(slug, entry);
  const taxLabel = taxLabelFor(suppliers.find((s) => s.id === entry.header.supplierId)?.stateCode, store.data?.stateCode);
  const total = preview(entry.lines, entry.header.otherCharges).totalMinor;
  const error = create.error instanceof ApiError ? create.error : null;
  return (
    <SheetFrame onClose={onClose} footer={<EntryFooter total={total} isSaving={create.isPending} onSave={save} onClose={onClose} />}>
      <div className="flex flex-col gap-8">
        <FormSection title="Supplier's bill">
          <SupplierPicker slug={slug} suppliers={suppliers} header={entry.header} onChange={entry.patchHeader} />
        </FormSection>
        <FormSection title="Items" description="Scan each item's barcode or search by name, style code or SKU.">
          <ItemSearch slug={slug} onAdd={entry.add} />
          {entry.lines.length > 0 ? <PurchaseLinesTable lines={entry.lines} onChange={entry.patchLine} onRemove={entry.remove} /> : null}
        </FormSection>
        <FormSection title="Totals and payment">
          <div className="grid gap-8 md:grid-cols-2">
            <PaymentFields header={entry.header} onChange={entry.patchHeader} />
            <Totals lines={entry.lines} header={entry.header} taxLabel={taxLabel} />
          </div>
        </FormSection>
        {shownProblems.length > 0 ? <ErrorState message={shownProblems.join(" ")} /> : null}
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
      </div>
    </SheetFrame>
  );
}

/** The sheet around the entry (the footer differs while suppliers load). */
function SheetFrame({ onClose, footer, children }: { onClose: () => void; footer?: ReactNode; children: ReactNode }) {
  return (
    <Modal
      isOpen
      onClose={onClose}
      side="right"
      size="xl"
      title="New purchase"
      description="Type in a supplier's bill. Stock and costs update when you save."
      footer={footer}
    >
      {children}
    </Modal>
  );
}

function EntryBody({ slug, initialSupplierId, onClose }: { slug: string; initialSupplierId: string; onClose: () => void }) {
  const suppliers = useSuppliers(slug, { pageSize: SUPPLIER_PAGE });
  if (suppliers.isPending) {
    return (
      <SheetFrame onClose={onClose}>
        <Spinner label="Loading suppliers" />
      </SheetFrame>
    );
  }
  if (suppliers.error) {
    return (
      <SheetFrame onClose={onClose}>
        <ErrorState message={suppliers.error.message} requestId={suppliers.error instanceof ApiError ? suppliers.error.requestId : undefined} />
      </SheetFrame>
    );
  }
  const list = suppliers.data.data;
  if (list.length === 0) {
    return (
      <SheetFrame onClose={onClose}>
        <EmptyState
          title="Add a supplier first"
          action={
            <LinkButton href="/suppliers?new=1" variant="primary" icon={PlusIcon}>
              Add a supplier
            </LinkButton>
          }
        >
          Purchases are entered against a supplier.
        </EmptyState>
      </SheetFrame>
    );
  }
  return <EntryForm slug={slug} suppliers={list} initialSupplierId={initialSupplierId} onClose={onClose} />;
}

/** "New purchase" as a sheet: mounted only while open, so every purchase starts empty. */
export function PurchaseEntrySheet({
  slug,
  isOpen,
  initialSupplierId,
  onClose,
}: {
  slug: string;
  isOpen: boolean;
  initialSupplierId: string;
  onClose: () => void;
}) {
  return isOpen ? <EntryBody slug={slug} initialSupplierId={initialSupplierId} onClose={onClose} /> : null;
}
