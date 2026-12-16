import { redirect } from "next/navigation";

/* Kept for old links and the default after sign-in: the counter is the start screen. */
export default function DashboardPage() {
  redirect("/pos");
}
