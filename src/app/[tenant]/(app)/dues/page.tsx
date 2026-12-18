import type { Metadata } from "next";
import { DuesScreen } from "@/features/dues/DuesScreen";

export const metadata: Metadata = { title: "Dues", robots: { index: false } };

export default async function DuesPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <DuesScreen slug={tenant} />;
}
