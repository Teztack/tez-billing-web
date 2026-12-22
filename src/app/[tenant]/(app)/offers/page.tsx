import type { Metadata } from "next";
import { OffersScreen } from "@/features/offers/OffersScreen";

export const metadata: Metadata = { title: "Offers", robots: { index: false } };

export default async function OffersPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <OffersScreen slug={tenant} />;
}
