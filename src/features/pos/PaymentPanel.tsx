"use client";

import { Button, TextInput } from "@/components/ui";
import { WalletIcon } from "@/assets/icons";
import { formatInr } from "@/lib/retail";
import { CreditNotePayment } from "./CreditNotePayment";
import { PAYMENT_MODES, type PaymentEntry } from "./use-payment-entry";

/*
  Split payments: type an amount against any mode, or press "Fill" to put the
  remaining amount there. Credit (udhar) needs the customer's phone number.
*/

function balanceText(remainingMinor: number): string {
  if (remainingMinor > 0) return `Still to collect ${formatInr(remainingMinor)}`;
  if (remainingMinor < 0) return `Over by ${formatInr(-remainingMinor)}: give change, enter the bill amount`;
  return "Fully paid";
}

export function PaymentPanel({ slug, entry, needsApproval }: { slug: string; entry: PaymentEntry; needsApproval: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <CreditNotePayment slug={slug} entry={entry} />
      <div className="grid gap-3 sm:grid-cols-2">
        {PAYMENT_MODES.map(({ mode, label }) => (
          <div key={mode} className="flex items-end gap-2">
            <TextInput
              className="flex-1"
              label={label}
              icon={WalletIcon}
              value={entry.amounts[mode]}
              onChange={(v) => entry.setAmount(mode, v)}
              inputMode="decimal"
              placeholder="0.00"
            />
            <Button variant="secondary" size="sm" className="mb-0.5" onPress={() => entry.fill(mode)} isDisabled={entry.remainingMinor <= 0}>
              Fill
            </Button>
          </div>
        ))}
      </div>
      <p className={entry.remainingMinor === 0 ? "text-sm text-muted tabular-nums" : "text-sm font-semibold text-fg tabular-nums"} aria-live="polite">
        {balanceText(entry.remainingMinor)}
      </p>
      {entry.isCreditWithoutCustomer ? <p className="text-sm text-danger">Credit needs the customer&apos;s phone number.</p> : null}
      {needsApproval ? (
        <TextInput
          label="Manager PIN"
          type="password"
          inputMode="numeric"
          value={entry.pin}
          onChange={entry.setPin}
          hint="A manager or owner approves the discount or the credit"
        />
      ) : null}
    </div>
  );
}
