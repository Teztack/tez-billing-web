import type { Metadata } from "next";
import { StockScreen } from "@/features/stock/StockScreen";

export const metadata: Metadata = { title: "Stock", robots: { index: false } };

export default async function StockPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <StockScreen slug={tenant} />;
}
