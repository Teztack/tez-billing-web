import type { Metadata } from "next";
import { SupportCenter } from "@/features/support/SupportCenter";

export const metadata: Metadata = { title: "Help", robots: { index: false } };

/* Signed-in only (middleware → /login): news from the hub, my tickets, ask for help. */
export default async function SupportPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <SupportCenter slug={tenant} />;
}
