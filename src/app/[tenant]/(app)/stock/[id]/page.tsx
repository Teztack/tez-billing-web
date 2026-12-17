import type { Metadata } from "next";
import { StockItem } from "@/features/stock/StockItem";

export const metadata: Metadata = { title: "Item stock", robots: { index: false } };

export default async function StockItemPage({ params }: { params: Promise<{ tenant: string; id: string }> }) {
  const { tenant, id } = await params;
  return <StockItem slug={tenant} variantId={id} />;
}
