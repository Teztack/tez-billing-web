import type { Metadata } from "next";
import { StyleDetail } from "@/features/catalog/StyleDetail";

export const metadata: Metadata = { title: "Style", robots: { index: false } };

export default async function StylePage({ params }: { params: Promise<{ tenant: string; id: string }> }) {
  const { tenant, id } = await params;
  return <StyleDetail slug={tenant} styleId={id} />;
}
