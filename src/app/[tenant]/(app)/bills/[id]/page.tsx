import type { Metadata } from "next";
import { getSite } from "@/api/public/site.api";
import { serverEnv } from "@/config/env";
import { InvoiceScreen } from "@/features/bills/InvoiceScreen";

export const metadata: Metadata = { title: "Invoice", robots: { index: false } };

const REVALIDATE_S = 60;

/* One invoice. ?print=1 opens the print dialog as soon as it has loaded. */
export default async function BillPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string; id: string }>;
  searchParams: Promise<{ print?: string }>;
}) {
  const { tenant, id } = await params;
  const { print } = await searchParams;
  const site = await getSite(tenant, { baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } });
  return <InvoiceScreen slug={tenant} billId={id} storeName={site.name} shouldPrint={print === "1"} />;
}
