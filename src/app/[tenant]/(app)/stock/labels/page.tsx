import type { Metadata } from "next";
import { LabelSheet } from "@/features/stock/LabelSheet";

export const metadata: Metadata = { title: "Print labels", robots: { index: false } };

interface Props {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ sku?: string; purchase?: string }>;
}

export default async function LabelsPage({ params, searchParams }: Props) {
  const [{ tenant }, query] = await Promise.all([params, searchParams]);
  return <LabelSheet slug={tenant} sku={query.sku} purchaseId={query.purchase} />;
}
