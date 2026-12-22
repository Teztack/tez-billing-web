import type { Metadata } from "next";
import { BillReaderScreen } from "@/features/bill-reader/BillReaderScreen";

export const metadata: Metadata = { title: "Read bills", robots: { index: false } };

export default async function ReadBillsPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <BillReaderScreen slug={tenant} />;
}
