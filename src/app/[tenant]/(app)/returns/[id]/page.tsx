import type { Metadata } from "next";
import { getSite } from "@/api/public/site.api";
import { serverEnv } from "@/config/env";
import { CreditNoteScreen } from "@/features/returns/CreditNoteScreen";

export const metadata: Metadata = { title: "Credit note", robots: { index: false } };

const REVALIDATE_S = 60;

export default async function CreditNotePage({ params }: { params: Promise<{ tenant: string; id: string }> }) {
  const { tenant, id } = await params;
  const site = await getSite(tenant, { baseUrl: serverEnv().API_URL, next: { revalidate: REVALIDATE_S } });
  return <CreditNoteScreen slug={tenant} id={id} storeName={site.name} />;
}
