"use client";

import Link from "next/link";
import type { Style } from "@/api/retail.types";
import { CatalogIcon, PlusIcon } from "@/assets/icons";
import { Button, EmptyState, ErrorState, LinkButton, PageHeader, Spinner, Table, TableCell, TableRow } from "@/components/ui";
import { useAttributes, useInstallDomain, useStyles } from "@/hooks/use-store-admin";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";

/*
  The catalog: first-time setup (install the clothing attributes and GST slabs),
  then the list of styles. Cost and margin are visible here: managers only.
*/

const PERCENT = 100;

const COLUMNS = [
  { label: "Code" },
  { label: "Name" },
  { label: "Category" },
  { label: "MRP", isNumeric: true },
  { label: "Price", isNumeric: true },
  { label: "Margin", isNumeric: true },
];

const NEW_STYLE = (
  <LinkButton href="/catalog/new" variant="primary" icon={PlusIcon}>
    New style
  </LinkButton>
);

function Setup({ slug }: { slug: string }) {
  const install = useInstallDomain(slug);
  return (
    <EmptyState
      title="Set up your catalog"
      icon={CatalogIcon}
      action={
        <Button onPress={() => install.mutate("clothing")} isLoading={install.isPending}>
          {install.isPending ? "Setting up…" : "Set up for a clothing store"}
        </Button>
      }
    >
      Adds clothing attributes (brand, category, season, fabric, size, colour, fit…) and the apparel GST slabs (5% up to ₹2,500, 18% above). You can change them
      later.
    </EmptyState>
  );
}

const marginText = (price: number, cost?: number) => (cost && price > 0 ? `${Math.round(((price - cost) / price) * PERCENT)}%` : "—");

function StyleTable({ rows }: { rows: Style[] }) {
  if (rows.length === 0) {
    return (
      <EmptyState title="No styles yet" icon={CatalogIcon} action={NEW_STYLE}>
        Add your first style with its sizes and colours; each size and colour gets its own barcode.
      </EmptyState>
    );
  }
  return (
    <Table caption="Styles" columns={COLUMNS}>
      {rows.map((s) => (
        <TableRow key={s.id}>
          <TableCell>
            <Link href={`/catalog/${s.id}`} className="font-medium text-fg underline-offset-4 hover:underline">
              {s.code}
            </Link>
          </TableCell>
          <TableCell className="max-w-64 truncate">{s.name}</TableCell>
          <TableCell isMuted>{String(s.attributes.category ?? "—")}</TableCell>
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

export function CatalogScreen({ slug }: { slug: string }) {
  const attributes = useAttributes(slug);
  const styles = useStyles(slug, 1);
  const hasStyles = (styles.data?.data.length ?? 0) > 0;
  return (
    <div>
      <PageHeader
        title="Catalog"
        description="Styles with their sizes and colours. Cost and margin are visible to managers only."
        actions={hasStyles ? NEW_STYLE : null}
      />
      <CatalogBody slug={slug} attributes={attributes} styles={styles} />
    </div>
  );
}

interface BodyProps {
  slug: string;
  attributes: ReturnType<typeof useAttributes>;
  styles: ReturnType<typeof useStyles>;
}

function CatalogBody({ slug, attributes, styles }: BodyProps) {
  if (attributes.isPending || styles.isPending) return <Spinner label="Loading the catalog" />;
  const error = attributes.error ?? styles.error;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  if ((attributes.data ?? []).length === 0) return <Setup slug={slug} />;
  return <StyleTable rows={styles.data?.data ?? []} />;
}
