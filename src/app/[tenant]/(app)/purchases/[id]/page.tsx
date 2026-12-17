import type { Metadata } from "next";
import { PurchaseDetail } from "@/features/purchases/PurchaseDetail";

export const metadata: Metadata = { title: "Purchase", robots: { index: false } };

export default async function PurchasePage({ params }: { params: Promise<{ tenant: string; id: string }> }) {
  const { tenant, id } = await params;
  return <PurchaseDetail slug={tenant} id={id} />;
}
