import type { Metadata } from "next";
import { ReturnsScreen } from "@/features/returns/ReturnsScreen";

export const metadata: Metadata = { title: "Returns", robots: { index: false } };

export default async function ReturnsPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <ReturnsScreen slug={tenant} />;
}
