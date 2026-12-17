import type { Metadata } from "next";
import { ReportsScreen } from "@/features/reports/ReportsScreen";

export const metadata: Metadata = { title: "Reports", robots: { index: false } };

export default async function ReportsPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <ReportsScreen slug={tenant} />;
}
