import type { Metadata } from "next";
import { CustomerList } from "@/features/customers/CustomerList";

export const metadata: Metadata = { title: "Customers", robots: { index: false } };

export default async function CustomersPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <CustomerList slug={tenant} />;
}
