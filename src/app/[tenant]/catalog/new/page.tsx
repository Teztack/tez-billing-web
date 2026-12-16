import type { Metadata } from "next";
import { NewStyleForm } from "@/features/catalog/NewStyleForm";

export const metadata: Metadata = { title: "New style", robots: { index: false } };

export default async function NewStylePage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <NewStyleForm slug={tenant} />;
}
