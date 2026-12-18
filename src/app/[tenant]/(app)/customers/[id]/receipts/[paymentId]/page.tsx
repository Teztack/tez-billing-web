import type { Metadata } from "next";
import { PaymentReceipt } from "@/features/customers/PaymentReceipt";

export const metadata: Metadata = { title: "Payment receipt", robots: { index: false } };

export default async function ReceiptPage({ params }: { params: Promise<{ tenant: string; id: string; paymentId: string }> }) {
  const { tenant, id, paymentId } = await params;
  return <PaymentReceipt slug={tenant} customerId={id} paymentId={paymentId} />;
}
