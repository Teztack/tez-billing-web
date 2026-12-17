import type { Metadata } from "next";
import { StockAdjust } from "@/features/stock/StockAdjust";

export const metadata: Metadata = { title: "Adjust stock", robots: { index: false } };

export default async function AdjustStockPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <StockAdjust slug={tenant} />;
}
