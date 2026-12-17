import type { Metadata } from "next";
import { PurchaseList } from "@/features/purchases/PurchaseList";

export const metadata: Metadata = { title: "Purchases", robots: { index: false } };

export default async function PurchasesPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <PurchaseList slug={tenant} />;
}
