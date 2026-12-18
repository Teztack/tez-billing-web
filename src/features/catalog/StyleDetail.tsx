"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { StyleWithVariants } from "@/api/retail.types";
import { StockIcon } from "@/assets/icons";
import { Button, Card, cx, ErrorState, inputClass, PageHeader, Spinner, SuccessNotice, Table, TableCell, TableRow, TextInput } from "@/components/ui";
import { useArchiveStyle, useReceiveStock, useStyle, useStyleOnWebsite } from "@/hooks/use-store-admin";
import { ApiError } from "@/lib/api-client";
import { axesText, formatInr } from "@/lib/retail";

/*
  A style's variants with their SKUs and barcodes, and stock in: type the
  quantity received per variant and the supplier, then save.
*/

const DIGITS = /^\d*$/;

const VARIANT_COLUMNS = [{ label: "Variant" }, { label: "SKU" }, { label: "Barcode" }, { label: "Price", isNumeric: true }, { label: "Received" }];

function VariantTable({ style, qty, onQty }: { style: StyleWithVariants; qty: Record<string, string>; onQty: (id: string, value: string) => void }) {
  return (
    <Table caption="Variants" columns={VARIANT_COLUMNS} isBare>
      {style.variants.map((v) => (
        <TableRow key={v.id}>
          <TableCell className="font-medium">{axesText(v.axes)}</TableCell>
          <TableCell isMuted>{v.sku}</TableCell>
          <TableCell isMuted className="font-mono text-xs">
            {v.barcode}
          </TableCell>
          <TableCell isNumeric>{formatInr(v.priceMinor)}</TableCell>
          <TableCell className="py-2">
            <label>
              <span className="sr-only">Quantity received of {axesText(v.axes)}</span>
              <input
                value={qty[v.id] ?? ""}
                onChange={(e) => DIGITS.test(e.target.value) && onQty(v.id, e.target.value)}
                inputMode="numeric"
                placeholder="0"
                className={cx(inputClass, "min-h-9 w-20 px-2 text-right tabular-nums")}
              />
            </label>
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

function StockIn({ slug, style }: { slug: string; style: StyleWithVariants }) {
  const receive = useReceiveStock(slug);
  const [note, setNote] = useState("Opening stock");
  const [qty, setQty] = useState<Record<string, string>>({});
  const lines = style.variants.map((v) => ({ variantId: v.id, qty: Number(qty[v.id] ?? 0), unitCostMinor: v.costMinor })).filter((l) => l.qty > 0);
  return (
    <Card
      as="section"
      title="Variants and opening stock"
      description="Pieces already on your shelf when you started with Tezretail. New stock from a supplier goes in through Purchases, which also records their bill and what you owe."
    >
      <div className="flex flex-col gap-5">
        <VariantTable style={style} qty={qty} onQty={(id, value) => setQty((q) => ({ ...q, [id]: value }))} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <TextInput className="flex-1" label="Note" value={note} onChange={setNote} />
          <Button
            icon={StockIcon}
            isDisabled={lines.length === 0 || !note.trim()}
            isLoading={receive.isPending}
            onPress={() => receive.mutate({ supplier: note, lines }, { onSuccess: () => setQty({}) })}
          >
            {receive.isPending ? "Saving…" : "Save opening stock"}
          </Button>
        </div>
        {receive.isSuccess ? <SuccessNotice>Added {receive.data.units} pieces of opening stock.</SuccessNotice> : null}
        {receive.error ? (
          <ErrorState message={receive.error.message} requestId={receive.error instanceof ApiError ? receive.error.requestId : undefined} />
        ) : null}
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
    <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-line-strong bg-surface-raised px-4 text-sm font-medium text-fg shadow-card has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent">
      <input
        type="checkbox"
        checked={isOn}
        disabled={toggle.isPending}
        onChange={(e) => {
          const isChecked = e.target.checked;
          setIsOn(isChecked);
          toggle.mutate({ id: styleId, showOnWebsite: isChecked }, { onError: () => setIsOn(!isChecked) });
        }}
        className="size-4 accent-primary"
      />
      Show on website
    </label>
  );
}

/** Archive: the style leaves the counter, search and website; it can be restored from Catalog → Archived. */
function ArchiveButton({ slug, styleId }: { slug: string; styleId: string }) {
  const router = useRouter();
  const archive = useArchiveStyle(slug);
  return (
    <Button
      variant="secondary"
      isLoading={archive.isPending}
      onPress={() => archive.mutate({ id: styleId, isArchived: true }, { onSuccess: () => router.push("/catalog") })}
    >
      Archive
    </Button>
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
        back={{ href: "/catalog", label: "Catalog" }}
        description={detailsText(data)}
        actions={
          <div className="flex flex-wrap gap-2">
            <WebsiteToggle slug={slug} styleId={data.id} isShown={data.showOnWebsite} />
            <ArchiveButton slug={slug} styleId={data.id} />
          </div>
        }
      />
      <StockIn slug={slug} style={data} />
    </div>
  );
}
