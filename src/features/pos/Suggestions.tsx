"use client";

import { motion } from "motion/react";
import type { LookupItem } from "@/api/retail.types";
import { PlusIcon, Sparkles } from "@/assets/icons";
import { Skeleton } from "@/components/ui";
import { useAlsoBought, usePopularItems, useUsualItems } from "@/hooks/use-suggestions";
import { axesText, formatInr } from "@/lib/retail";

/*
  One-click adding at the counter, from the store's own sales:
    QuickPick     the best sellers as tiles under the scan box (a tap adds one)
    Suggestions   "Often bought with these" (from the bill's items) and the customer's usual items, as chips
  Items already on the bill are left out of the suggestions.
*/

const TILES = 8;

function Tile({ item, onAdd }: { item: LookupItem; onAdd: (item: LookupItem) => void }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      onClick={() => onAdd(item)}
      aria-label={`Add ${item.styleName} ${axesText(item.axes)}`.trim()}
      className="flex min-h-16 flex-col items-start justify-between gap-1 rounded-control border border-line bg-surface-raised p-2.5 text-left shadow-card transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-pop"
    >
      <span className="line-clamp-1 text-sm font-medium text-fg">{item.styleName}</span>
      <span className="flex w-full items-baseline justify-between gap-2 text-xs">
        <span className="truncate text-muted">{axesText(item.axes) || item.sku}</span>
        <span className="shrink-0 font-medium text-fg tabular-nums">{formatInr(item.priceMinor)}</span>
      </span>
    </motion.button>
  );
}

export function QuickPick({ slug, onAdd }: { slug: string; onAdd: (item: LookupItem) => void }) {
  const { data, isPending } = usePopularItems(slug);
  if (isPending) {
    return (
      <div aria-busy="true" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
    );
  }
  const items = (data ?? []).slice(0, TILES);
  if (items.length === 0) return null;
  return (
    <section aria-label="Quick add" className="flex flex-col gap-2">
      <h3 className="text-xs font-medium text-subtle">Quick add · best sellers</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {items.map((item) => (
          <Tile key={item.id} item={item} onAdd={onAdd} />
        ))}
      </div>
    </section>
  );
}

function Chips({ title, items, onAdd }: { title: string; items: LookupItem[]; onAdd: (item: LookupItem) => void }) {
  if (items.length === 0) return null;
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h3 className="flex items-center gap-1.5 text-xs font-medium text-subtle">
        <Sparkles aria-hidden className="size-3.5" />
        {title}
      </h3>
      <ul className="flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onAdd(item)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface-raised px-3 text-sm text-fg shadow-card transition-colors duration-150 hover:bg-surface-sunken"
            >
              <PlusIcon aria-hidden className="size-3.5 text-muted" />
              <span className="max-w-48 truncate">
                {item.styleName} <span className="text-muted">{axesText(item.axes)}</span>
              </span>
              <span className="text-xs text-subtle tabular-nums">{formatInr(item.priceMinor)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Suggestions({
  slug,
  onBill,
  customer,
  onAdd,
}: {
  slug: string;
  onBill: string[];
  customer: { id: string; name: string } | null;
  onAdd: (item: LookupItem) => void;
}) {
  const also = useAlsoBought(slug, onBill);
  const usual = useUsualItems(slug, customer?.id ?? null);
  const isNew = (item: LookupItem) => !onBill.includes(item.id);
  return (
    <>
      <Chips title={`${customer?.name || "This customer"} usually buys`} items={(usual.data ?? []).filter(isNew)} onAdd={onAdd} />
      {onBill.length > 0 ? <Chips title="Often bought with these" items={(also.data ?? []).filter(isNew)} onAdd={onAdd} /> : null}
    </>
  );
}
