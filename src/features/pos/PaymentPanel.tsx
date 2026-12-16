"use client";

import { useState } from "react";
import type { Payment, PaymentMode } from "@/api/retail.types";
import { Button, TextInput } from "@/components/ui";
import { formatInr, parseRupees, rupeesText } from "@/lib/retail";
import { settle } from "./cart-state";

/*
  Split payments: type an amount against any mode, or press "Fill" to put the
  remaining amount there. Credit (udhar) needs the customer's phone number.
*/

const MODES: Array<{ mode: PaymentMode; label: string }> = [
  { mode: "cash", label: "Cash" },
  { mode: "upi", label: "UPI" },
  { mode: "card", label: "Card" },
  { mode: "wallet", label: "Wallet" },
  { mode: "credit", label: "Credit (udhar)" },
];

const MIN_PIN_LENGTH = 4;
const NO_AMOUNTS: Record<PaymentMode, string> = { cash: "", upi: "", card: "", wallet: "", credit: "" };

export interface PaymentPanelProps {
  totalMinor: number;
  needsApproval: boolean;
  hasCustomer: boolean;
  isSaving: boolean;
  onFinalize: (payments: Payment[], pin?: string) => void;
  onHold: () => void;
}

function balanceText(remainingMinor: number): string {
  if (remainingMinor > 0) return `Still to collect: ${formatInr(remainingMinor)}`;
  if (remainingMinor < 0) return `Over by ${formatInr(-remainingMinor)}: give change and enter the bill amount`;
  return "Fully paid";
}

interface SaveCheck {
  props: PaymentPanelProps;
  remainingMinor: number;
  isCreditWithoutCustomer: boolean;
  pin: string;
}

function canSaveBill({ props, remainingMinor, isCreditWithoutCustomer, pin }: SaveCheck): boolean {
  const isApproved = !props.needsApproval || pin.length >= MIN_PIN_LENGTH;
  return props.totalMinor > 0 && remainingMinor === 0 && !isCreditWithoutCustomer && isApproved && !props.isSaving;
}

function SaveButtons({ props, canSave, onSave }: { props: PaymentPanelProps; canSave: boolean; onSave: () => void }) {
  return (
    <div className="flex gap-2">
      <Button variant="secondary" onPress={props.onHold} isDisabled={props.isSaving || props.totalMinor === 0}>
        Hold bill
      </Button>
      <Button className="flex-1" onPress={onSave} isDisabled={!canSave}>
        {props.isSaving ? "Saving…" : "Save & print"}
      </Button>
    </div>
  );
}

export function PaymentPanel(props: PaymentPanelProps) {
  const [amounts, setAmounts] = useState(NO_AMOUNTS);
  const [pin, setPin] = useState("");
  const entered: Payment[] = MODES.map(({ mode }) => ({ mode, amountMinor: parseRupees(amounts[mode]) ?? 0 }));
  const { payments, remainingMinor } = settle(props.totalMinor, entered);
  const isCreditWithoutCustomer = payments.some((p) => p.mode === "credit") && !props.hasCustomer;
  const canSave = canSaveBill({ props, remainingMinor, isCreditWithoutCustomer, pin });
  const fill = (mode: PaymentMode) => setAmounts((a) => ({ ...a, [mode]: rupeesText((parseRupees(a[mode]) ?? 0) + remainingMinor) }));

  return (
    <section aria-label="Payment" className="flex flex-col gap-3">
      {MODES.map(({ mode, label }) => (
        <div key={mode} className="flex items-end gap-2">
          <TextInput className="flex-1" label={label} value={amounts[mode]} onChange={(v) => setAmounts((a) => ({ ...a, [mode]: v }))} inputMode="decimal" />
          <Button variant="secondary" onPress={() => fill(mode)} isDisabled={remainingMinor <= 0}>
            Fill
          </Button>
        </div>
      ))}
      <p className={remainingMinor === 0 ? "text-sm text-muted" : "font-medium text-danger"} aria-live="polite">
        {balanceText(remainingMinor)}
      </p>
      {isCreditWithoutCustomer ? <p className="text-sm text-danger">Credit needs the customer&apos;s phone number.</p> : null}
      {props.needsApproval ? (
        <TextInput label="Manager PIN" type="password" inputMode="numeric" value={pin} onChange={setPin} hint="A manager or owner approves the discount" />
      ) : null}
      <SaveButtons props={props} canSave={canSave} onSave={() => props.onFinalize(payments, props.needsApproval ? pin : undefined)} />
    </section>
  );
}
