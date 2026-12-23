"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { StyleWithVariants } from "@/api/retail.types";
import { Archive, StockIcon } from "@/assets/icons";
import {
  Button,
  cx,
  ErrorState,
  inputClass,
  Menu,
  Modal,
  PageHeader,
  SectionHeader,
  Spinner,
  Table,
  TableCell,
  TableRow,
  TextInput,
  useToast,
} from "@/components/ui";
import { useArchiveStyle, useReceiveStock, useStyle, useStyleOnWebsite } from "@/hooks/use-store-admin";
import { ApiError } from "@/lib/api-client";
import { axesText, formatInr } from "@/lib/retail";

/*
  A style's variants with their SKUs and barcodes. "Add opening stock" opens a dialog to type the pieces already
  on the shelf per variant; archive is in the more menu.
*/

const DIGITS = /^\d*$/;

const VARIANT_COLUMNS = [{ label: "Variant" }, { label: "SKU" }, { label: "Barcode", isWide: true }, { label: "Price", isNumeric: true }];
const STOCK_COLUMNS = [{ label: "Variant" }, { label: "SKU" }, { label: "Pieces" }];

function VariantTable({ style }: { style: StyleWithVariants }) {
  return (
    <Table caption="Variants" columns={VARIANT_COLUMNS}>
      {style.variants.map((v) => (
        <TableRow key={v.id}>
          <TableCell className="font-medium">{axesText(v.axes)}</TableCell>
          <TableCell isMuted>{v.sku}</TableCell>
          <TableCell isMuted isWide className="font-mono text-xs">
            {v.barcode}
          </TableCell>
          <TableCell isNumeric>{formatInr(v.priceMinor)}</TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

function StockTable({ style, qty, onQty }: { style: StyleWithVariants; qty: Record<string, string>; onQty: (id: string, value: string) => void }) {
  return (
    <Table caption="Opening stock per variant" columns={STOCK_COLUMNS} isBare>
      {style.variants.map((v) => (
        <TableRow key={v.id}>
          <TableCell className="font-medium">{axesText(v.axes)}</TableCell>
          <TableCell isMuted>{v.sku}</TableCell>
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

function OpeningStockDialog({ slug, style, isOpen, onClose }: { slug: string; style: StyleWithVariants; isOpen: boolean; onClose: () => void }) {
  const receive = useReceiveStock(slug);
  const toast = useToast();
  const [note, setNote] = useState("Opening stock");
  const [qty, setQty] = useState<Record<string, string>>({});
  const lines = style.variants.map((v) => ({ variantId: v.id, qty: Number(qty[v.id] ?? 0), unitCostMinor: v.costMinor })).filter((l) => l.qty > 0);
  const save = () =>
    receive.mutate(
      { supplier: note, lines },
      {
        onSuccess: (r) => {
          setQty({});
          onClose();
          toast(`Added ${r.units} pieces of opening stock`);
        },
      },
    );
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add opening stock"
      description="Pieces already on your shelf when you started with Tezretail. New stock from a supplier goes in through Purchases, which also records their bill and what you owe."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button icon={StockIcon} isDisabled={lines.length === 0 || !note.trim()} isLoading={receive.isPending} onPress={save}>
            {receive.isPending ? "Saving…" : "Save opening stock"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <StockTable style={style} qty={qty} onQty={(id, value) => setQty((q) => ({ ...q, [id]: value }))} />
        <TextInput label="Note" value={note} onChange={setNote} />
        {receive.error ? (
          <ErrorState message={receive.error.message} requestId={receive.error instanceof ApiError ? receive.error.requestId : undefined} />
        ) : null}
      </div>
    </Modal>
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
function MoreMenu({ slug, styleId }: { slug: string; styleId: string }) {
  const router = useRouter();
  const archive = useArchiveStyle(slug);
  const toast = useToast();
  return (
    <Menu
      label="More actions for this style"
      items={[
        {
          label: "Archive",
          icon: Archive,
          onSelect: () =>
            archive.mutate(
              { id: styleId, isArchived: true },
              {
                onSuccess: () => {
                  toast("Style archived");
                  router.push("/catalog");
                },
              },
            ),
        },
      ]}
    />
  );
}

export function StyleDetail({ slug, styleId }: { slug: string; styleId: string }) {
  const { data, error, isPending } = useStyle(slug, styleId);
  const [isStocking, setIsStocking] = useState(false);
  if (isPending) return <Spinner label="Loading the style" />;
  if (error || !data) return <ErrorState message={error?.message ?? "Not found"} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  return (
    <div>
      <PageHeader
        title={`${data.code} · ${data.name}`}
        back={{ href: "/catalog", label: "Catalog" }}
        description={detailsText(data)}
        actions={
          <>
            <WebsiteToggle slug={slug} styleId={data.id} isShown={data.showOnWebsite} />
            <Button icon={StockIcon} onPress={() => setIsStocking(true)}>
              Add opening stock
            </Button>
            <MoreMenu slug={slug} styleId={data.id} />
          </>
        }
      />
      <section aria-labelledby="variants-heading">
        <SectionHeader id="variants-heading" title={`Variants · ${data.variants.length}`} description="Each size and colour has its own SKU and barcode." />
        <VariantTable style={data} />
      </section>
      <OpeningStockDialog slug={slug} style={data} isOpen={isStocking} onClose={() => setIsStocking(false)} />
    </div>
  );
}
