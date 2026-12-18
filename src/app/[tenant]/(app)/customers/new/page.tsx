import type { Metadata } from "next";
import { CustomerForm } from "@/features/customers/CustomerForm";

export const metadata: Metadata = { title: "Add a customer", robots: { index: false } };

export default async function NewCustomerPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <CustomerForm slug={tenant} />;
}
