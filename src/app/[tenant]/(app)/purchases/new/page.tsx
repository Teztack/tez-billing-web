import { redirect } from "next/navigation";

/* A new purchase is a sheet over the purchase list now (ADR-0004); old links open it there. */
export default async function NewPurchasePage({ searchParams }: { searchParams: Promise<{ supplier?: string }> }) {
  const { supplier } = await searchParams;
  redirect(supplier ? `/purchases?new=1&supplier=${encodeURIComponent(supplier)}` : "/purchases?new=1");
}
