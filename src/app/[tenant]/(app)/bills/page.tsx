import type { Metadata } from "next";
import { BillList } from "@/features/bills/BillList";

export const metadata: Metadata = { title: "Bills", robots: { index: false } };

export default async function BillsPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <BillList slug={tenant} />;
}
