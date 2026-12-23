"use client";

import { Banknote, CreditCard, Smartphone } from "@/assets/icons";
import { Button } from "@/components/ui";
import { formatInr } from "@/lib/retail";

/*
  One click: the whole bill paid by cash, UPI or card, saved and sent to print. For the usual single-mode sale;
  split payments, credit, wallets and credit notes still go through the fields below.
*/

export type QuickMode = "cash" | "upi" | "card";

const MODES: Array<{ mode: QuickMode; label: string; icon: typeof Banknote }> = [
  { mode: "cash", label: "Cash", icon: Banknote },
  { mode: "upi", label: "UPI", icon: Smartphone },
  { mode: "card", label: "Card", icon: CreditCard },
];

export function QuickPay({
  totalMinor,
  isReady,
  isSaving,
  onPay,
}: {
  totalMinor: number;
  isReady: boolean;
  isSaving: boolean;
  onPay: (mode: QuickMode) => void;
}) {
  return (
    <section aria-label="Pay in one click" className="flex flex-col gap-2">
      <h3 className="text-xs font-medium text-subtle">{totalMinor > 0 ? `Paid in full, ${formatInr(totalMinor)}: save & print` : "Pay in one click"}</h3>
      <div className="grid grid-cols-3 gap-2">
        {MODES.map(({ mode, label, icon }) => (
          <Button
            key={mode}
            variant="secondary"
            icon={icon}
            isDisabled={!isReady || isSaving}
            onPress={() => onPay(mode)}
            label={`${label}: pay in full and print`}
          >
            {label}
          </Button>
        ))}
      </div>
    </section>
  );
}
