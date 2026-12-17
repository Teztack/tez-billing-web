import type { Metadata } from "next";
import { SupplierDetail } from "@/features/purchases/SupplierDetail";

export const metadata: Metadata = { title: "Supplier", robots: { index: false } };

export default async function SupplierPage({ params }: { params: Promise<{ tenant: string; id: string }> }) {
  const { tenant, id } = await params;
  return <SupplierDetail slug={tenant} id={id} />;
}
