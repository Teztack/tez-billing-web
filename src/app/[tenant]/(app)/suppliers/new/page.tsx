import type { Metadata } from "next";
import { SupplierForm } from "@/features/purchases/SupplierForm";

export const metadata: Metadata = { title: "Add a supplier", robots: { index: false } };

export default async function NewSupplierPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <SupplierForm slug={tenant} />;
}
