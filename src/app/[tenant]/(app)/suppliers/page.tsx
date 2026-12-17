import type { Metadata } from "next";
import { SupplierList } from "@/features/purchases/SupplierList";

export const metadata: Metadata = { title: "Suppliers", robots: { index: false } };

export default async function SuppliersPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <SupplierList slug={tenant} />;
}
