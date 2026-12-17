import type { Metadata } from "next";
import { CustomerDetail } from "@/features/customers/CustomerDetail";

export const metadata: Metadata = { title: "Customer", robots: { index: false } };

export default async function CustomerPage({ params }: { params: Promise<{ tenant: string; id: string }> }) {
  const { tenant, id } = await params;
  return <CustomerDetail slug={tenant} id={id} />;
}
