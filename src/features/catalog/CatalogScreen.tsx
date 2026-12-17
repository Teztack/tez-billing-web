"use client";

import Link from "next/link";
import { useState } from "react";
import type { Style } from "@/api/retail.types";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, Card, EmptyState, ErrorState, Spinner } from "@/components/ui";
import { PlusIcon } from "@/assets/icons";
import { useAttributes, useInstallDomain, useStyles } from "@/hooks/use-store-admin";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";

/*
  The catalog: first-time setup (install the clothing attributes and GST slabs),
  then the list of styles. Cost and margin are visible here: managers only.
*/

function Setup({ slug }: { slug: string }) {
  const install = useInstallDomain(slug);
  return (
    <EmptyState title="Set up your catalog">
      <p className="mb-3">
        Adds clothing attributes (brand, category, season, fabric, size, colour, fit…) and the apparel GST slabs (5% up to ₹2,500, 18% above). You can change
        them later.
      </p>
      <Button onPress={() => install.mutate("clothing")} isDisabled={install.isPending}>
        {install.isPending ? "Setting up…" : "Set up for a clothing store"}
      </Button>
    </EmptyState>
  );
}

const PERCENT = 100;

const marginText = (price: number, cost?: number) => (cost && price > 0 ? `${Math.round(((price - cost) / price) * PERCENT)}%` : "—");

function StyleTable({ rows }: { rows: Style[] }) {
  if (rows.length === 0) return <EmptyState title="No styles yet">Add your first style with its sizes and colours.</EmptyState>;
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">Styles</caption>
      <thead>
        <tr className="border-b border-line text-left text-xs text-muted">
          <th className="py-2 font-medium">Code</th>
          <th className="py-2 font-medium">Name</th>
          <th className="py-2 font-medium">Category</th>
          <th className="py-2 text-right font-medium">MRP</th>
          <th className="py-2 text-right font-medium">Price</th>
          <th className="py-2 text-right font-medium">Margin</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((s) => (
          <tr key={s.id} className="border-b border-line last:border-b-0 hover:bg-surface-raised">
            <td className="py-2.5">
              <Link href={`/catalog/${s.id}`} className="font-medium text-fg hover:underline">
                {s.code}
              </Link>
            </td>
            <td className="py-2 text-fg">{s.name}</td>
            <td className="py-2 text-muted">{String(s.attributes.category ?? "—")}</td>
            <td className="py-2 text-right text-muted">{formatInr(s.mrpMinor)}</td>
            <td className="py-2 text-right text-fg">{formatInr(s.priceMinor)}</td>
            <td className="py-2 text-right text-muted">{marginText(s.priceMinor, s.costMinor)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function CatalogScreen({ slug }: { slug: string }) {
  const [page] = useState(1);
  const attributes = useAttributes(slug);
  const styles = useStyles(slug, page);
  const newStyle = (
    <Link
      href="/catalog/new"
      className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-fg shadow-sm hover:bg-accent/90 [&_svg]:size-4"
    >
      <PlusIcon aria-hidden="true" /> New style
    </Link>
  );
  return (
    <section aria-labelledby="catalog-heading">
      <PageHeader
        titleId="catalog-heading"
        title="Catalog"
        description="Styles with their sizes and colours. Cost and margin are visible to managers only."
        crumbs={[{ label: "Catalog" }]}
        actions={newStyle}
      />
      <CatalogBody slug={slug} attributes={attributes} styles={styles} />
    </section>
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
  return (
    <Card>
      <StyleTable rows={styles.data?.data ?? []} />
    </Card>
  );
}
