import type { Metadata } from "next";
import { HomeScreen } from "@/features/home/HomeScreen";

export const metadata: Metadata = { title: "Home", robots: { index: false } };

/* Home: the start screen after sign-in — quick actions, today's numbers, latest bills and low stock. */
export default async function HomePage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <HomeScreen slug={tenant} />;
}
