import type { Metadata } from "next";
import { ExpensesScreen } from "@/features/cashbook/ExpensesScreen";

export const metadata: Metadata = { title: "Expenses", robots: { index: false } };

export default async function ExpensesPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <ExpensesScreen slug={tenant} />;
}
