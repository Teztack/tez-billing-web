import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEBill, type EBill } from "@/api/public/e-bill.api";
import { serverEnv } from "@/config/env";
import { EBillPage } from "@/features/storefront/EBillPage";
import { ApiError } from "@/lib/api-client";

const NOT_FOUND = 404;

type Props = { params: Promise<{ tenant: string; token: string }> };

// A customer's bill: never indexed, never cached (the link expires and the bill can be cancelled)
export const metadata: Metadata = { title: "Your bill", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

async function loadBill(tenant: string, token: string): Promise<EBill> {
  try {
    return await getEBill(tenant, token, { baseUrl: serverEnv().API_URL, cache: "no-store" });
  } catch (err) {
    // Unknown, expired or another store's link: the same "not found"
    if (err instanceof ApiError && err.status === NOT_FOUND) notFound();
    throw err;
  }
}

export default async function EBillRoute({ params }: Props) {
  const { tenant, token } = await params;
  return <EBillPage eBill={await loadBill(tenant, token)} />;
}
