"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { StockRow, StockShow, StockSummary } from "@/api/admin/stock.api";
import { AlertIcon, BarcodeIcon, SearchIcon, StockIcon, WalletIcon } from "@/assets/icons";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  LinkButton,
  PageHeader,
  Segmented,
  Spinner,
  StatTile,
  Table,
  TableCell,
  TableRow,
  TextInput,
} from "@/components/ui";
import { useStock, useStockSummary } from "@/hooks/use-stock";
import { useUrlState } from "@/hooks/use-url-state";
import { ApiError } from "@/lib/api-client";
import { axesText, formatInr } from "@/lib/retail";

/*
  Stock: what is on the shelf, what it is worth at average cost, and what is running low (at or below its
  reorder level) or out. From here: adjust, count, print labels, or open an item's history.
*/

const DEFAULTS = { q: "", show: "all", page: "1" };
const SEARCH_DELAY_MS = 300;
const SHOW: Array<{ value: StockShow; label: string }> = [
  { value: "all", label: "All" },
  { value: "low", label: "Low" },
  { value: "out", label: "Out of stock" },
];
const COLUMNS = [
  { label: "Item" },
  { label: "SKU" },
  { label: "On hand", isNumeric: true },
  { label: "Reorder at", isNumeric: true },
  { label: "Value at cost", isNumeric: true },
];

function Tiles({ summary }: { summary: StockSummary }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatTile
        icon={WalletIcon}
        label="Stock value at cost"
        value={formatInr(summary.valueAtCostMinor)}
        detail={`${formatInr(summary.valueAtPriceMinor)} at selling price`}
      />
      <StatTile icon={StockIcon} label="Pieces on hand" value={String(summary.pieces)} detail={`${summary.items} items`} />
      <StatTile icon={AlertIcon} label="Running low" value={String(summary.lowCount)} detail="At or below the reorder level" />
      <StatTile icon={AlertIcon} label="Out of stock" value={String(summary.outCount)} detail="Nothing on the shelf" />
    </div>
  );
}

function StockBadge({ row }: { row: StockRow }) {
  if (row.isOut) return <Badge>Out</Badge>;
  if (row.isLow) return <Badge>Low</Badge>;
  return null;
}

function Rows({ rows }: { rows: StockRow[] }) {
  return (
    <Table caption="Stock on hand" columns={COLUMNS}>
      {rows.map((r) => (
        <TableRow key={r.variantId}>
          <TableCell>
            <Link href={`/stock/${r.variantId}`} className="font-medium text-fg underline-offset-4 hover:underline">
              {r.styleName}
            </Link>{" "}
            <span className="text-muted">{axesText(r.axes)}</span>
          </TableCell>
          <TableCell isMuted>{r.sku}</TableCell>
          <TableCell isNumeric>
            <span className="inline-flex items-center gap-2">
              <StockBadge row={r} />
              <span className="font-semibold tabular-nums">{r.onHand}</span>
            </span>
          </TableCell>
          <TableCell isNumeric isMuted>
            {r.reorderLevel > 0 ? r.reorderLevel : "—"}
          </TableCell>
          <TableCell isNumeric>{formatInr(r.valueMinor)}</TableCell>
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

function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (page: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-3 text-sm text-muted">
      <Button variant="secondary" size="sm" isDisabled={page <= 1} onPress={() => onPage(page - 1)}>
        Previous
      </Button>
      <span>
        Page {page} of {totalPages}
      </span>
      <Button variant="secondary" size="sm" isDisabled={page >= totalPages} onPress={() => onPage(page + 1)}>
        Next
      </Button>
    </div>
  );
}

function Results({ rows, q, show }: { rows: StockRow[]; q: string; show: StockShow }) {
  if (rows.length > 0) return <Rows rows={rows} />;
  if (q) return <EmptyState title={`No item matches “${q}”`} icon={SearchIcon} />;
  if (show !== "all") return <EmptyState title={show === "low" ? "Nothing is running low" : "Nothing is out of stock"} icon={StockIcon} />;
  return (
    <EmptyState title="No items yet" icon={StockIcon} action={<LinkButton href="/catalog/new">Add an item</LinkButton>}>
      Add items in the Catalog, then enter purchases to bring in stock.
    </EmptyState>
  );
}

const headerActions = (
  <div className="flex flex-wrap gap-2">
    <LinkButton href="/stock/labels" variant="secondary" icon={BarcodeIcon}>
      Print labels
    </LinkButton>
    <LinkButton href="/stock/count" variant="secondary">
      Count stock
    </LinkButton>
    <LinkButton href="/stock/adjust">Adjust stock</LinkButton>
  </div>
);

/** Search, filter and page, kept in the URL. */
function useFilters() {
  const url = useUrlState(DEFAULTS);
  const show: StockShow = SHOW.find((s) => s.value === url.get("show"))?.value ?? "all";
  return { url, q: url.get("q"), show, page: Math.max(1, Number(url.get("page")) || 1) };
}

export function StockScreen({ slug }: { slug: string }) {
  const { url, q, show, page } = useFilters();
  const [text, setText] = useSearch(q, (next) => url.set({ q: next, page: "1" }));
  const summary = useStockSummary(slug);
  const { data, error, isPending } = useStock(slug, { q: q || undefined, show, page });
  return (
    <div>
      <PageHeader title="Stock" description="What is on the shelf, what it is worth, and what to reorder." actions={headerActions} />
      <div className="flex flex-col gap-6">
        {summary.data ? <Tiles summary={summary.data} /> : null}
        <div className="flex flex-wrap items-end gap-3">
          <TextInput
            className="min-w-56 flex-1"
            label="Search stock"
            isLabelHidden
            type="search"
            icon={SearchIcon}
            value={text}
            onChange={setText}
            placeholder="Item name, style code, SKU or barcode"
          />
          <Segmented label="Show" options={SHOW} value={show} onChange={(next) => url.set({ show: next, page: "1" })} />
        </div>
        {isPending ? <Spinner label="Loading stock" /> : null}
        {error ? <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} /> : null}
        {data ? <Results rows={data.data} q={q} show={show} /> : null}
        {data ? <Pager page={page} totalPages={data.page.totalPages} onPage={(next) => url.set({ page: String(next) })} /> : null}
      </div>
    </div>
  );
}
