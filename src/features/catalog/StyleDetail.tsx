"use client";

import { useState } from "react";
import type { StyleWithVariants } from "@/api/retail.types";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, Card, ErrorState, Spinner, TextInput } from "@/components/ui";
import { StockIcon } from "@/assets/icons";
import { useReceiveStock, useStyle, useStyleOnWebsite } from "@/hooks/use-store-admin";
import { ApiError } from "@/lib/api-client";
import { axesText, formatInr } from "@/lib/retail";

/*
  A style's variants with their SKUs and barcodes, and stock in: type the
  quantity received per variant and the supplier, then save.
*/

const DIGITS = /^\d*$/;

function VariantTable({ style, qty, onQty }: { style: StyleWithVariants; qty: Record<string, string>; onQty: (id: string, value: string) => void }) {
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Variants</caption>
      <thead>
        <tr className="border-b border-line text-left text-xs text-muted">
          <th className="py-2 font-medium">Variant</th>
          <th className="py-2 font-medium">SKU</th>
          <th className="py-2 font-medium">Barcode</th>
          <th className="py-2 text-right font-medium">Price</th>
          <th className="py-2 font-medium">Received</th>
        </tr>
      </thead>
      <tbody>
        {style.variants.map((v) => (
          <tr key={v.id} className="border-b border-line last:border-b-0">
            <td className="py-2 font-medium text-fg">{axesText(v.axes)}</td>
            <td className="py-2 text-muted">{v.sku}</td>
            <td className="py-2 font-mono text-muted">{v.barcode}</td>
            <td className="py-2 text-right text-fg">{formatInr(v.priceMinor)}</td>
            <td className="py-2">
              <label>
                <span className="sr-only">Quantity received of {axesText(v.axes)}</span>
                <input
                  value={qty[v.id] ?? ""}
                  onChange={(e) => DIGITS.test(e.target.value) && onQty(v.id, e.target.value)}
                  inputMode="numeric"
                  placeholder="0"
                  className="w-20 rounded-lg border border-line bg-surface px-2 py-1 text-sm text-fg shadow-sm"
                />
              </label>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function StockIn({ slug, style }: { slug: string; style: StyleWithVariants }) {
  const receive = useReceiveStock(slug);
  const [supplier, setSupplier] = useState("");
  const [qty, setQty] = useState<Record<string, string>>({});
  const lines = style.variants.map((v) => ({ variantId: v.id, qty: Number(qty[v.id] ?? 0), unitCostMinor: v.costMinor })).filter((l) => l.qty > 0);
  return (
    <Card as="section" title="Variants and stock in" description="Type the quantity received for each variant, then the supplier, and save.">
      <div className="flex flex-col gap-4">
        <VariantTable style={style} qty={qty} onQty={(id, value) => setQty((q) => ({ ...q, [id]: value }))} />
        <div className="flex items-end gap-2">
          <TextInput className="flex-1" label="Supplier" value={supplier} onChange={setSupplier} placeholder="e.g. Tirupur Mills" />
          <Button
            isDisabled={lines.length === 0 || !supplier.trim() || receive.isPending}
            onPress={() => receive.mutate({ supplier, lines }, { onSuccess: () => setQty({}) })}
          >
            <StockIcon aria-hidden="true" /> Save stock in
          </Button>
        </div>
        {receive.isSuccess ? (
          <p role="status" className="text-sm text-fg">
            Received {receive.data.units} pieces.
          </p>
        ) : null}
        {receive.error ? <ErrorState message={receive.error.message} /> : null}
      </div>
    </Card>
  );
}

const detailsText = (style: StyleWithVariants) =>
  [`HSN ${style.hsnCode}`, `MRP ${formatInr(style.mrpMinor)}`, `Price ${formatInr(style.priceMinor)}`, ...Object.values(style.attributes).map(String)].join(
    " · ",
  );

/** "Show on website": whether this style appears in the store's public shop. */
function WebsiteToggle({ slug, styleId, isShown }: { slug: string; styleId: string; isShown: boolean }) {
  const toggle = useStyleOnWebsite(slug);
  const [isOn, setIsOn] = useState(isShown);
  return (
    <label className="flex items-center gap-2 text-sm text-fg">
      <input
        type="checkbox"
        checked={isOn}
        disabled={toggle.isPending}
        onChange={(e) => {
          const isChecked = e.target.checked;
          setIsOn(isChecked);
          toggle.mutate({ id: styleId, showOnWebsite: isChecked }, { onError: () => setIsOn(!isChecked) });
        }}
        className="size-4 accent-accent"
      />
      Show on website
    </label>
  );
}

export function StyleDetail({ slug, styleId }: { slug: string; styleId: string }) {
  const { data, error, isPending } = useStyle(slug, styleId);
  if (isPending) return <Spinner label="Loading the style" />;
  if (error || !data) return <ErrorState message={error?.message ?? "Not found"} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  return (
    <div>
      <PageHeader
        title={`${data.code} · ${data.name}`}
        description={detailsText(data)}
        crumbs={[{ label: "Catalog", href: "/catalog" }, { label: data.code }]}
        actions={<WebsiteToggle slug={slug} styleId={data.id} isShown={data.showOnWebsite} />}
      />
      <StockIn slug={slug} style={data} />
    </div>
  );
}
