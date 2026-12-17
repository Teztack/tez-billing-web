import type { Metadata } from "next";
import { CatalogScreen } from "@/features/catalog/CatalogScreen";

export const metadata: Metadata = { title: "Catalog", robots: { index: false } };

export default async function CatalogPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <CatalogScreen slug={tenant} />;
}
