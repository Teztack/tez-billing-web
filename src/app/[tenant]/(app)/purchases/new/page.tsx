import type { Metadata } from "next";
import { PurchaseEntry } from "@/features/purchases/PurchaseEntry";

export const metadata: Metadata = { title: "New purchase", robots: { index: false } };

interface Props {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ supplier?: string }>;
}

export default async function NewPurchasePage({ params, searchParams }: Props) {
  const [{ tenant }, { supplier }] = await Promise.all([params, searchParams]);
  return <PurchaseEntry slug={tenant} initialSupplierId={supplier ?? ""} />;
}
