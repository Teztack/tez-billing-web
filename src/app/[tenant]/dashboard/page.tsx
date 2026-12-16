import type { Metadata } from "next";
import { MyProjects } from "@/features/dashboard/MyProjects";

export const metadata: Metadata = { title: "My projects", robots: { index: false } };

/* Signed-in only: the middleware sends signed-out visitors to /login; the API checks again. */
export default async function DashboardPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant } = await params;
  return <MyProjects slug={tenant} />;
}
