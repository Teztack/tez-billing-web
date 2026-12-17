import type { Metadata } from "next";
import { PosScreen } from "@/features/pos/PosScreen";

export const metadata: Metadata = { title: "Billing", robots: { index: false } };

const DEFAULT_COUNTER = "Counter 1";

/*
  The billing counter. ?counter=Counter 2 names this screen's counter (one browser
  tab per counter); ?creditNote=CN/… starts an exchange with that credit note ready to apply;
  ?duplicate=<bill id> starts a new bill as a copy of that one.
*/
export default async function PosPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ counter?: string; creditNote?: string; duplicate?: string }>;
}) {
  const { tenant } = await params;
  const { counter, creditNote, duplicate } = await searchParams;
  return (
    <PosScreen
      slug={tenant}
      counter={counter?.trim() || DEFAULT_COUNTER}
      creditNote={creditNote?.trim() || undefined}
      duplicate={duplicate?.trim() || undefined}
    />
  );
}
