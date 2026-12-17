"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { StockMovementEntry, StockRow } from "@/api/admin/stock.api";
import { BarcodeIcon, StockIcon, WalletIcon } from "@/assets/icons";
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LinkButton,
  PageHeader,
  SectionHeader,
  Spinner,
  StatTile,
  SuccessNotice,
  Table,
  TableCell,
  TableRow,
  TextInput,
} from "@/components/ui";
import { useItemHistory, useSetReorderLevel } from "@/hooks/use-stock";
import { ApiError } from "@/lib/api-client";
import { axesText, formatInr } from "@/lib/retail";
import { movementHref, movementLabel, signedQty } from "./stock-labels";

/* One item's stock: on hand, cost and value, its reorder level, and every movement with the stock after it. */

const COLUMNS = [{ label: "When" }, { label: "What" }, { label: "Change", isNumeric: true }, { label: "Stock after", isNumeric: true }];
const DIGITS = /^\d*$/;

const whenText = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function What({ entry }: { entry: StockMovementEntry }) {
  const href = movementHref(entry);
  const label = movementLabel(entry);
  if (!entry.refLabel) return <span>{label}</span>;
  return (
    <span>
      {label} ·{" "}
      {href ? (
        <Link href={href} className="font-medium text-accent underline underline-offset-4 hover:no-underline">
          {entry.refLabel}
        </Link>
      ) : (
        entry.refLabel
      )}
    </span>
  );
}

function History({ entries }: { entries: StockMovementEntry[] }) {
  if (entries.length === 0) return <EmptyState title="No stock movements yet" icon={StockIcon} />;
  return (
    <Table caption="Stock history" columns={COLUMNS}>
      {entries.map((e) => (
        <TableRow key={e.id}>
          <TableCell isMuted className="whitespace-nowrap">
            {whenText(e.at)}
          </TableCell>
          <TableCell>
            <What entry={e} />
          </TableCell>
          <TableCell isNumeric className="font-medium">
            {signedQty(e.qtyDelta)}
          </TableCell>
          <TableCell isNumeric isMuted>
            {e.balanceAfter}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

function ReorderLevel({ slug, item }: { slug: string; item: StockRow }) {
  const save = useSetReorderLevel(slug);
  const [level, setLevel] = useState(String(item.reorderLevel));
  function onSubmit(event: FormEvent) {
    event.preventDefault();
    save.mutate({ variantId: item.variantId, reorderLevel: Number(level || 0) });
  }
  return (
    <Card as="section" title="Reorder level" description="When stock falls to this many or fewer, the item shows as low. 0 turns the alert off.">
      <form onSubmit={onSubmit} className="flex flex-col gap-4 sm:flex-row sm:items-end" aria-label="Reorder level">
        <TextInput label="Reorder at" inputMode="numeric" value={level} onChange={(v) => DIGITS.test(v) && setLevel(v)} className="sm:w-40" />
        <Button type="submit" variant="secondary" isLoading={save.isPending}>
          Save
        </Button>
      </form>
      {save.isSuccess ? <SuccessNotice>Saved.</SuccessNotice> : null}
      {save.error ? <ErrorState message={save.error.message} /> : null}
    </Card>
  );
}

export function StockItem({ slug, variantId }: { slug: string; variantId: string }) {
  const { data, error, isPending } = useItemHistory(slug, variantId);
  if (isPending) return <Spinner label="Loading the item" />;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  const { item } = data;
  return (
    <div>
      <PageHeader
        title={`${item.styleName} ${axesText(item.axes)}`.trim()}
        back={{ href: "/stock", label: "Stock" }}
        description={`${item.styleCode} · SKU ${item.sku} · barcode ${item.barcode}`}
        actions={
          <LinkButton href={`/stock/labels?sku=${encodeURIComponent(item.sku)}`} variant="secondary" icon={BarcodeIcon}>
            Print labels
          </LinkButton>
        }
      />
      <div className="flex max-w-4xl flex-col gap-10">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatTile
            icon={StockIcon}
            label="On hand"
            value={String(item.onHand)}
            detail={item.isOut ? "Out of stock" : item.isLow ? "Running low" : "In stock"}
          />
          <StatTile icon={WalletIcon} label="Average cost" value={formatInr(item.costMinor)} detail={`Sells at ${formatInr(item.priceMinor)}`} />
          <StatTile icon={WalletIcon} label="Value at cost" value={formatInr(item.valueMinor)} />
        </div>
        <ReorderLevel slug={slug} item={item} />
        <section aria-labelledby="history-heading">
          <SectionHeader id="history-heading" title="Stock history" description="Newest first: what changed the stock, and what was left after it." />
          <History entries={data.entries} />
        </section>
      </div>
    </div>
  );
}
