import type { Metadata } from "next";
import { SupportTicket } from "@/features/support/SupportTicket";

export const metadata: Metadata = { title: "Ticket", robots: { index: false } };

export default async function SupportTicketPage({ params }: { params: Promise<{ tenant: string; id: string }> }) {
  const { tenant, id } = await params;
  return <SupportTicket slug={tenant} id={id} />;
}
