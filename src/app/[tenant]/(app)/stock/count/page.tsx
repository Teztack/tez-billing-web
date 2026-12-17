import type { Metadata } from "next";
import { StockCount } from "@/features/stock/StockCount";

export const metadata: Metadata = { title: "Count stock", robots: { index: false } };

export default async function CountStockPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <StockCount slug={tenant} />;
}
