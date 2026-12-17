import type { Metadata } from "next";
import { DayCloseScreen } from "@/features/cashbook/DayCloseScreen";

export const metadata: Metadata = { title: "Day close", robots: { index: false } };

export default async function DayClosePage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <DayCloseScreen slug={tenant} />;
}
