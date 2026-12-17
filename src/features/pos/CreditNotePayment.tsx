"use client";

import { useState } from "react";
import { getCreditNoteBalance } from "@/api/account/returns.api";
import { Button, TextInput } from "@/components/ui";
import { ReturnsIcon } from "@/assets/icons";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";
import type { PaymentEntry } from "./use-payment-entry";

/* Exchange: apply a credit note's balance to this bill (up to what is still to collect). */

const NOT_FOUND = 404;
const MIN_NUMBER_LENGTH = 3;

export function CreditNotePayment({ slug, entry }: { slug: string; entry: PaymentEntry }) {
  const [message, setMessage] = useState<string | undefined>();
  const [isChecking, setIsChecking] = useState(false);

  async function apply() {
    setIsChecking(true);
    try {
      const found = await getCreditNoteBalance(slug, entry.note.number.trim());
      if (found.balanceMinor <= 0) setMessage("This credit note has been fully used");
      else {
        entry.applyNote(found.balanceMinor);
        setMessage(`Balance ${formatInr(found.balanceMinor)}`);
      }
    } catch (err) {
      setMessage(err instanceof ApiError && err.status === NOT_FOUND ? "No credit note with this number" : "Couldn't check the credit note");
    } finally {
      setIsChecking(false);
    }
  }

  const applied = entry.note.amountMinor > 0 ? `Using ${formatInr(entry.note.amountMinor)} from ${entry.note.number}` : message;
  return (
    <div className="flex items-end gap-2">
      <TextInput
        className="flex-1"
        label="Credit note (exchange)"
        icon={ReturnsIcon}
        value={entry.note.number}
        onChange={(v) => {
          entry.setNoteNumber(v.toUpperCase());
          setMessage(undefined);
        }}
        placeholder="CN/26-27/0000001"
        hint={applied}
      />
      <Button
        variant="secondary"
        size="sm"
        className={applied ? "mb-6" : "mb-0.5"}
        isDisabled={entry.note.number.trim().length < MIN_NUMBER_LENGTH || entry.remainingMinor <= 0}
        isLoading={isChecking}
        onPress={() => void apply()}
      >
        Apply
      </Button>
    </div>
  );
}
