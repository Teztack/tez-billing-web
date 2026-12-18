import type { Metadata } from "next";
import { ImportScreen } from "@/features/catalog/ImportScreen";

export const metadata: Metadata = { title: "Import items", robots: { index: false } };

export default async function ImportPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <ImportScreen slug={tenant} />;
}
