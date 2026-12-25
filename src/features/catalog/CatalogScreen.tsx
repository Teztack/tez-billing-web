"use client";

import { useState, type ReactNode } from "react";
import type { Style } from "@/api/retail.types";
import { ArchiveRestore, CatalogIcon, DeleteIcon, PlusIcon, Upload } from "@/assets/icons";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Menu,
  PageHeader,
  Pagination,
  Segmented,
  Table,
  TableCell,
  TableLink,
  TableRow,
  TableSkeleton,
  useToast,
} from "@/components/ui";
import { useArchiveStyle, useCatalogAttributes, useDeleteStyle, useStyles } from "@/hooks/use-store-admin";
import { useUrlState } from "@/hooks/use-url-state";
import { itemSource } from "@/features/shared/search-sources";
import { SuggestSearch } from "@/features/shared/SuggestSearch";
import { ImportSheet } from "./ImportScreen";
import { NewStyleSheet } from "./NewStyleForm";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";

/*
  The catalog: the styles as a paged table (a new store gets the clothing attributes and GST slabs by itself the
  first time, no setup step). "New style" and "Import items" open sheets (?new=1, ?import=1). Cost and margin: managers only.
*/

const PERCENT = 100;

const DEFAULTS = { view: "live", page: "1", new: "", import: "" };
const COLUMNS = [
  { label: "Code" },
  { label: "Name" },
  { label: "Category", isWide: true },
  { label: "MRP", isNumeric: true },
  { label: "Price", isNumeric: true },
  { label: "Margin", isNumeric: true },
];

const marginText = (price: number, cost?: number) => (cost && price > 0 ? `${Math.round(((price - cost) / price) * PERCENT)}%` : "—");

function StyleTable({ rows, footer, onNew }: { rows: Style[]; footer: ReactNode; onNew: () => void }) {
  if (rows.length === 0) {
    return (
      <EmptyState
        title="No styles yet"
        icon={CatalogIcon}
        action={
          <Button icon={PlusIcon} onPress={onNew}>
            New style
          </Button>
        }
      >
        Add your first style with its sizes and colours; each size and colour gets its own barcode.
      </EmptyState>
    );
  }
  return (
    <Table caption="Styles" columns={COLUMNS} footer={footer}>
      {rows.map((s) => (
        <TableRow key={s.id}>
          <TableCell>
            <TableLink href={`/catalog/${s.id}`}>{s.code}</TableLink>
          </TableCell>
          <TableCell className="max-w-64 truncate">{s.name}</TableCell>
          <TableCell isMuted isWide>
            {String(s.attributes.category ?? "—")}
          </TableCell>
          <TableCell isNumeric isMuted>
            {formatInr(s.mrpMinor)}
          </TableCell>
          <TableCell isNumeric>{formatInr(s.priceMinor)}</TableCell>
          <TableCell isNumeric isMuted>
            {marginText(s.priceMinor, s.costMinor)}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

type View = "live" | "archived";
const VIEWS: Array<{ value: View; label: string }> = [
  { value: "live", label: "In use" },
  { value: "archived", label: "Archived" },
];

function ArchivedRow({ slug, style }: { slug: string; style: Style }) {
  const archive = useArchiveStyle(slug);
  const remove = useDeleteStyle(slug);
  const toast = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  return (
    <TableRow>
      <TableCell className="font-medium">{style.code}</TableCell>
      <TableCell className="max-w-64 truncate">
        {style.name}
        {archive.error ? <span className="block text-xs font-semibold text-danger">{archive.error.message}</span> : null}
      </TableCell>
      <TableCell className="py-1 text-right">
        <Menu
          label={`Actions for ${style.code}`}
          items={[
            {
              label: "Restore",
              icon: ArchiveRestore,
              onSelect: () => archive.mutate({ id: style.id, isArchived: false }, { onSuccess: () => toast(`${style.code} restored`) }),
            },
            { label: "Delete", icon: DeleteIcon, isDanger: true, onSelect: () => setIsDeleting(true) },
          ]}
        />
        <ConfirmDialog
          isOpen={isDeleting}
          onClose={() => setIsDeleting(false)}
          title={`Delete ${style.code} · ${style.name}?`}
          description="For good. Only a style never sold, bought or stocked can be deleted."
          confirmLabel="Delete style"
          isLoading={remove.isPending}
          error={remove.error?.message}
          onConfirm={() =>
            remove.mutate(style.id, {
              onSuccess: () => {
                setIsDeleting(false);
                toast(`${style.code} deleted`);
              },
            })
          }
        />
      </TableCell>
    </TableRow>
  );
}

function ArchivedTable({ slug, rows, footer }: { slug: string; rows: Style[]; footer: ReactNode }) {
  if (rows.length === 0) {
    return (
      <EmptyState title="Nothing archived" icon={CatalogIcon}>
        Styles you archive leave the counter, search and website, and wait here to be restored. One never sold, bought or stocked can be deleted.
      </EmptyState>
    );
  }
  return (
    <Table caption="Archived styles" columns={[{ label: "Code" }, { label: "Name" }, { label: "Actions", isLabelHidden: true }]} footer={footer}>
      {rows.map((s) => (
        <ArchivedRow key={s.id} slug={slug} style={s} />
      ))}
    </Table>
  );
}

/** Find an item by name, style code or SKU: matches open their style as you type. */
function ItemFind({ slug }: { slug: string }) {
  const [text, setText] = useState("");
  return (
    <SuggestSearch
      slug={slug}
      source={itemSource}
      className="min-w-56 flex-1"
      label="Find an item"
      value={text}
      onChange={setText}
      placeholder="Name, style code or SKU"
    />
  );
}

export function CatalogScreen({ slug }: { slug: string }) {
  const url = useUrlState(DEFAULTS);
  const view: View = url.get("view") === "archived" ? "archived" : "live";
  const page = Math.max(1, Number(url.get("page")) || 1);
  const attributes = useCatalogAttributes(slug);
  const styles = useStyles(slug, page, view === "archived");
  const onNew = () => url.set({ new: "1" });
  return (
    <div>
      <PageHeader
        title="Catalog"
        description="Styles with their sizes and colours. Cost and margin are visible to managers only."
        actions={
          <>
            <Button variant="secondary" icon={Upload} onPress={() => url.set({ import: "1" })}>
              Import items
            </Button>
            <Button icon={PlusIcon} onPress={onNew}>
              New style
            </Button>
          </>
        }
      />
      <NewStyleSheet slug={slug} isOpen={url.get("new") === "1"} onClose={() => url.set({ new: "" })} />
      <ImportSheet slug={slug} isOpen={url.get("import") === "1"} onClose={() => url.set({ import: "" })} />
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <ItemFind slug={slug} />
          <Segmented label="Show" options={VIEWS} value={view} onChange={(next) => url.set({ view: next, page: "1" })} />
        </div>
        <CatalogBody
          slug={slug}
          attributes={attributes}
          styles={styles}
          isArchived={view === "archived"}
          onNew={onNew}
          onPage={(p) => url.set({ page: String(p) })}
        />
      </div>
    </div>
  );
}

interface BodyProps {
  slug: string;
  attributes: ReturnType<typeof useCatalogAttributes>;
  styles: ReturnType<typeof useStyles>;
  isArchived: boolean;
  onNew: () => void;
  onPage: (page: number) => void;
}

function StyleRows({ slug, styles, isArchived, onNew, onPage }: Omit<BodyProps, "attributes">) {
  const rows = styles.data?.data ?? [];
  const footer = styles.data ? <Pagination label="Styles" info={styles.data.page} onPage={onPage} /> : null;
  return isArchived ? <ArchivedTable slug={slug} rows={rows} footer={footer} /> : <StyleTable rows={rows} footer={footer} onNew={onNew} />;
}

function CatalogBody({ attributes, ...props }: BodyProps) {
  if (attributes.isPending || props.styles.isPending) return <TableSkeleton caption="Styles" columns={COLUMNS} />;
  const error = attributes.error ?? props.styles.error;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  return <StyleRows {...props} />;
}
