"use client";

import Link from "next/link";
import { useState } from "react";
import type { StyleWithVariants } from "@/api/retail.types";
import { Button, ErrorState, Spinner, TextInput } from "@/components/ui";
import { useReceiveStock, useStyle } from "@/hooks/use-store-admin";
import { ApiError } from "@/lib/api-client";
import { axesText, formatInr } from "@/lib/retail";

/*
  A style's variants with their SKUs and barcodes, and stock in: type the
  quantity received per variant and the supplier, then save.
*/

const DIGITS = /^\d*$/;

function StockIn({ slug, style }: { slug: string; style: StyleWithVariants }) {
  const receive = useReceiveStock(slug);
  const [supplier, setSupplier] = useState("");
  const [qty, setQty] = useState<Record<string, string>>({});
  const lines = style.variants.map((v) => ({ variantId: v.id, qty: Number(qty[v.id] ?? 0), unitCostMinor: v.costMinor })).filter((l) => l.qty > 0);
  return (
    <section aria-labelledby="stock-heading" className="flex flex-col gap-3">
      <h2 id="stock-heading" className="text-lg font-medium text-fg">
        Variants and stock in
      </h2>
      <table className="w-full text-sm">
        <caption className="sr-only">Variants</caption>
        <thead>
          <tr className="border-b border-line text-left text-muted">
            <th className="py-2">Variant</th>
            <th className="py-2">SKU</th>
            <th className="py-2">Barcode</th>
            <th className="py-2 text-right">Price</th>
            <th className="py-2">Received</th>
          </tr>
        </thead>
        <tbody>
          {style.variants.map((v) => (
            <tr key={v.id} className="border-b border-line">
              <td className="py-2 text-fg">{axesText(v.axes)}</td>
              <td className="py-2 text-muted">{v.sku}</td>
              <td className="py-2 font-mono text-muted">{v.barcode}</td>
              <td className="py-2 text-right text-fg">{formatInr(v.priceMinor)}</td>
              <td className="py-2">
                <label>
                  <span className="sr-only">Quantity received of {axesText(v.axes)}</span>
                  <input
                    value={qty[v.id] ?? ""}
                    onChange={(e) => DIGITS.test(e.target.value) && setQty((q) => ({ ...q, [v.id]: e.target.value }))}
                    inputMode="numeric"
                    className="w-20 rounded-card border border-line bg-surface px-2 py-1 text-fg"
                  />
                </label>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-end gap-2">
        <TextInput className="flex-1" label="Supplier" value={supplier} onChange={setSupplier} />
        <Button
          isDisabled={lines.length === 0 || !supplier.trim() || receive.isPending}
          onPress={() => receive.mutate({ supplier, lines }, { onSuccess: () => setQty({}) })}
        >
          Save stock in
        </Button>
      </div>
      {receive.isSuccess ? (
        <p role="status" className="text-fg">
          Received {receive.data.units} pieces.
        </p>
      ) : null}
      {receive.error ? <ErrorState message={receive.error.message} /> : null}
    </section>
  );
}

export function StyleDetail({ slug, styleId }: { slug: string; styleId: string }) {
  const { data, error, isPending } = useStyle(slug, styleId);
  if (isPending) return <Spinner label="Loading the style" />;
  if (error || !data) return <ErrorState message={error?.message ?? "Not found"} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  return (
    <div className="flex flex-col gap-4">
      <Link href="/catalog" className="text-fg underline">
        ← Catalog
      </Link>
      <h1 className="text-2xl font-semibold text-fg">
        {data.code} · {data.name}
      </h1>
      <p className="text-muted">
        HSN {data.hsnCode} · MRP {formatInr(data.mrpMinor)} · Price {formatInr(data.priceMinor)} ·{" "}
        {Object.entries(data.attributes)
          .map(([k, v]) => `${k}: ${String(v)}`)
          .join(" · ")}
      </p>
      <StockIn slug={slug} style={data} />
    </div>
  );
}
