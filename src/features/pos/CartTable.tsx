"use client";

import { useState } from "react";
import type { QuoteLine } from "@/api/retail.types";
import { axesText, formatInr, formatRate, parsePercent, percentText } from "@/lib/retail";
import type { CartAction, CartItem } from "./cart-state";

/*
  The bill lines: quantity −/+, a % discount per line, the priced total from the
  quote, and a stock warning ("warn but allow": the sale still goes through).
*/

interface RowProps {
  line: CartItem;
  priced?: QuoteLine;
  dispatch: (action: CartAction) => void;
}

function DiscountCell({ line, dispatch }: Omit<RowProps, "priced">) {
  const [text, setText] = useState(line.discount?.kind === "percent" ? percentText(line.discount.value) : "");
  const id = line.item.id;
  function commit(value: string) {
    setText(value);
    const bp = value.trim() ? parsePercent(value) : 0;
    if (bp !== null) dispatch({ type: "lineDiscount", variantId: id, discount: bp > 0 ? { kind: "percent", value: bp } : undefined });
  }
  return (
    <label className="flex items-center gap-1">
      <span className="sr-only">Discount % on {line.item.styleName}</span>
      <input
        value={text}
        onChange={(e) => commit(e.target.value)}
        inputMode="decimal"
        className="w-14 rounded-card border border-line bg-surface px-2 py-1 text-right text-fg"
      />
      <span aria-hidden="true" className="text-muted">
        %
      </span>
    </label>
  );
}

function CartRow({ line, priced, dispatch }: RowProps) {
  const id = line.item.id;
  const name = `${line.item.styleName} ${axesText(line.item.axes)}`;
  return (
    <tr className="border-b border-line align-top">
      <td className="py-2 pr-2">
        <span className="font-medium text-fg">{line.item.styleName}</span> <span className="text-muted">{axesText(line.item.axes)}</span>
        <span className="block text-xs text-muted">
          {line.item.sku} · HSN {line.item.hsnCode}
          {priced ? ` · GST ${formatRate(priced.rateBp)}` : ""}
        </span>
        {priced?.isShort ? <span className="block text-xs text-danger">Only {priced.onHand} in stock: sale allowed, check the shelf</span> : null}
      </td>
      <td className="py-2 pr-2 text-right text-fg">{formatInr(line.item.priceMinor)}</td>
      <td className="py-2 pr-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={`One less ${name}`}
            onClick={() => dispatch({ type: "setQty", variantId: id, qty: line.qty - 1 })}
            className="size-8 rounded-card border border-line text-fg"
          >
            −
          </button>
          <span aria-label={`Quantity of ${name}`} className="w-8 text-center text-fg">
            {line.qty}
          </span>
          <button
            type="button"
            aria-label={`One more ${name}`}
            onClick={() => dispatch({ type: "setQty", variantId: id, qty: line.qty + 1 })}
            className="size-8 rounded-card border border-line text-fg"
          >
            +
          </button>
        </div>
      </td>
      <td className="py-2 pr-2">
        <DiscountCell line={line} dispatch={dispatch} />
      </td>
      <td className="py-2 pr-2 text-right font-medium text-fg">{priced ? formatInr(priced.totalMinor) : "…"}</td>
      <td className="py-2">
        <button
          type="button"
          aria-label={`Remove ${name}`}
          onClick={() => dispatch({ type: "remove", variantId: id })}
          className="rounded-card px-2 text-danger"
        >
          ✕
        </button>
      </td>
    </tr>
  );
}

export function CartTable({ items, priced, dispatch }: { items: CartItem[]; priced: QuoteLine[]; dispatch: (action: CartAction) => void }) {
  const byVariant = new Map(priced.map((p) => [p.variantId, p]));
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Items on this bill</caption>
      <thead>
        <tr className="border-b border-line text-left text-muted">
          <th className="py-2">Item</th>
          <th className="py-2 text-right">Price</th>
          <th className="py-2">Qty</th>
          <th className="py-2">Disc.</th>
          <th className="py-2 text-right">Amount</th>
          <th className="py-2">
            <span className="sr-only">Remove</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((line) => (
          <CartRow key={line.item.id} line={line} priced={byVariant.get(line.item.id)} dispatch={dispatch} />
        ))}
      </tbody>
    </table>
  );
}
