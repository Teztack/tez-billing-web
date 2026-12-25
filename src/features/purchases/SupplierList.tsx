"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { Supplier } from "@/api/admin/purchases.api";
import { SuppliersIcon, PlusIcon, SearchIcon } from "@/assets/icons";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  Segmented,
  Table,
  TableCell,
  TableLink,
  TableRow,
  TableSkeleton,
  type TableColumn,
} from "@/components/ui";
import { useSuppliers } from "@/hooks/use-purchases";
import { useUrlDialog, useUrlState } from "@/hooks/use-url-state";
import { supplierSource } from "@/features/shared/search-sources";
import { SuggestSearch } from "@/features/shared/SuggestSearch";
import { SupplierFormDialog } from "./SupplierForm";
import { ApiError } from "@/lib/api-client";
import { balanceText } from "./purchase-labels";

/*
  Suppliers: search by name, phone or GSTIN; "We owe" puts the largest balances first. Search and
  filter and page live in the URL; "Add supplier" opens a dialog (?new=1). Owners and managers only.
*/

const DEFAULTS = { q: "", show: "all", page: "1" };
const COLUMNS: TableColumn[] = [
  { label: "Supplier" },
  { label: "Phone", isWide: true },
  { label: "GSTIN", isWide: true },
  { label: "Balance", isNumeric: true },
];
const SEARCH_DELAY_MS = 300;
const SHOW = [
  { value: "all", label: "All" },
  { value: "due", label: "We owe" },
] as const;

type Show = (typeof SHOW)[number]["value"];

function SupplierRows({ rows, footer }: { rows: Supplier[]; footer: ReactNode }) {
  return (
    <Table caption="Suppliers" columns={COLUMNS} footer={footer}>
      {rows.map((s) => (
        <TableRow key={s.id}>
          <TableCell>
            <TableLink href={`/suppliers/${s.id}`}>{s.name}</TableLink>
            {s.contactName ? <span className="block text-xs text-subtle">{s.contactName}</span> : null}
          </TableCell>
          <TableCell isMuted isWide className="tabular-nums">
            {s.phone || "—"}
          </TableCell>
          <TableCell isMuted isWide className="font-mono text-xs">
            {s.gstin ?? "—"}
          </TableCell>
          <TableCell isNumeric>
            {s.balanceDueMinor === 0 ? <Badge>Settled</Badge> : <span className="font-semibold">{balanceText(s.balanceDueMinor)}</span>}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

function useSearch(initial: string, onSearch: (q: string) => void) {
  const [text, setText] = useState(initial);
  useEffect(() => {
    if (text === initial) return;
    const timer = setTimeout(() => onSearch(text.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // onSearch changes identity with the URL; the text is what matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return [text, setText] as const;
}

function Results({ rows, q, show, footer, onAdd }: { rows: Supplier[]; q: string; show: Show; footer: ReactNode; onAdd: () => void }) {
  if (rows.length > 0) return <SupplierRows rows={rows} footer={footer} />;
  if (q) {
    return (
      <EmptyState title={`No supplier matches “${q}”`} icon={SearchIcon}>
        Check the spelling, or search by phone number or GSTIN.
      </EmptyState>
    );
  }
  return (
    <EmptyState
      title={show === "due" ? "You owe no supplier anything" : "No suppliers yet"}
      icon={SuppliersIcon}
      action={
        show === "due" ? undefined : (
          <Button icon={PlusIcon} onPress={onAdd}>
            Add a supplier
          </Button>
        )
      }
    >
      {show === "due"
        ? "Unpaid purchase bills appear here until you pay them."
        : "Add the mills and wholesalers you buy from, then enter their bills under Purchases."}
    </EmptyState>
  );
}

function errorOf(error: Error | null) {
  return error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null;
}

export function SupplierList({ slug }: { slug: string }) {
  const url = useUrlState(DEFAULTS);
  const q = url.get("q");
  const show: Show = url.get("show") === "due" ? "due" : "all";
  const [text, setText] = useSearch(q, (next) => url.set({ q: next, page: "1" }));
  const page = Math.max(1, Number(url.get("page")) || 1);
  const dialog = useUrlDialog("new");
  const { data, error, isPending } = useSuppliers(slug, { q: q || undefined, hasDue: show === "due", page });
  return (
    <div>
      <PageHeader
        title="Suppliers"
        description="Who you buy from, and what you owe each of them."
        actions={
          <Button icon={PlusIcon} onPress={dialog.open}>
            Add supplier
          </Button>
        }
      />
      <SupplierFormDialog slug={slug} isOpen={dialog.isOpen} onClose={dialog.close} />
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end gap-3">
          <SuggestSearch
            slug={slug}
            source={supplierSource}
            className="min-w-56 flex-1"
            label="Search suppliers"
            value={text}
            onChange={setText}
            placeholder="Name, phone or GSTIN"
          />
          <Segmented label="Show" options={[...SHOW]} value={show} onChange={(next) => url.set({ show: next, page: "1" })} />
        </div>
        {isPending ? <TableSkeleton caption="Suppliers" columns={COLUMNS} /> : null}
        {errorOf(error)}
        {data ? (
          <Results
            rows={data.data}
            q={q}
            show={show}
            onAdd={dialog.open}
            footer={<Pagination label="Suppliers" info={data.page} onPage={(p) => url.set({ page: String(p) })} />}
          />
        ) : null}
      </div>
    </div>
  );
}
