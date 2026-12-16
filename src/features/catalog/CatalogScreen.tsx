"use client";

import Link from "next/link";
import { useState } from "react";
import type { Style } from "@/api/retail.types";
import { Button, EmptyState, ErrorState, Spinner } from "@/components/ui";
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
        <tr className="border-b border-line text-left text-muted">
          <th className="py-2">Code</th>
          <th className="py-2">Name</th>
          <th className="py-2">Category</th>
          <th className="py-2 text-right">MRP</th>
          <th className="py-2 text-right">Price</th>
          <th className="py-2 text-right">Margin</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((s) => (
          <tr key={s.id} className="border-b border-line">
            <td className="py-2">
              <Link href={`/catalog/${s.id}`} className="text-fg underline">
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
  if (attributes.isPending || styles.isPending) return <Spinner label="Loading the catalog" />;
  const error = attributes.error ?? styles.error;
  if (error) return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
  if ((attributes.data ?? []).length === 0) return <Setup slug={slug} />;
  return (
    <section aria-labelledby="catalog-heading" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 id="catalog-heading" className="text-2xl font-semibold text-fg">
          Catalog
        </h1>
        <Link href="/catalog/new" className="rounded-card bg-accent px-4 py-2 font-medium text-accent-fg">
          New style
        </Link>
      </div>
      <StyleTable rows={styles.data?.data ?? []} />
    </section>
  );
}
