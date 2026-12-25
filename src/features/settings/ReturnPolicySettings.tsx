"use client";

import { useState, type FormEvent } from "react";
import type { StoreSettings } from "@/api/retail.types";
import { Button, Checkbox, ErrorState, TextInput, useToast } from "@/components/ui";
import { EditableSection } from "./EditableSection";
import { useUpdateSettings } from "@/hooks/use-store-admin";

/*
  Settings → Return policy: how long customers have for a refund and for an
  exchange, and whether sale items can be refunded (otherwise exchange only).
  The counter's Returns screen applies these automatically.
*/

const DAYS = /^\d{1,3}$/;

function PolicyForm({ slug, initial, onSaved }: { slug: string; initial: StoreSettings; onSaved: () => void }) {
  const update = useUpdateSettings(slug);
  const toast = useToast();
  const [returnDays, setReturnDays] = useState(String(initial.returnWindowDays));
  const [exchangeDays, setExchangeDays] = useState(String(initial.exchangeWindowDays));
  const [isSaleRefundable, setIsSaleRefundable] = useState(initial.allowSaleItemRefunds);
  const isValid = DAYS.test(returnDays) && DAYS.test(exchangeDays) && Number(exchangeDays) >= Number(returnDays);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!isValid) return;
    update.mutate(
      { returnWindowDays: Number(returnDays), exchangeWindowDays: Number(exchangeDays), allowSaleItemRefunds: isSaleRefundable },
      {
        onSuccess: () => {
          toast("Return policy saved");
          onSaved();
        },
      },
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2" aria-label="Return policy">
      <TextInput label="Refund within (days)" inputMode="numeric" value={returnDays} onChange={setReturnDays} hint="Cash, UPI or card back" />
      <TextInput
        label="Exchange within (days)"
        inputMode="numeric"
        value={exchangeDays}
        onChange={setExchangeDays}
        hint="A credit note to spend"
        error={isValid ? undefined : "Use whole days, with the exchange window at least as long as the refund window"}
      />
      <div className="sm:col-span-2">
        <Checkbox
          label="Items sold at a discount can be refunded"
          hint="Otherwise sale items can only be exchanged"
          isChecked={isSaleRefundable}
          onChange={setIsSaleRefundable}
        />
      </div>
      <div className="flex flex-col gap-4 sm:col-span-2">
        {update.error ? <ErrorState message={update.error.message} /> : null}
        <div>
          <Button type="submit" isDisabled={!isValid} isLoading={update.isPending}>
            {update.isPending ? "Saving…" : "Save policy"}
          </Button>
        </div>
      </div>
    </form>
  );
}

export function ReturnPolicySettings({ slug, initial }: { slug: string; initial: StoreSettings }) {
  return (
    <EditableSection
      title="Return policy"
      description="Applied automatically on the Returns screen."
      summary={[
        ["Refund within", `${initial.returnWindowDays} days`],
        ["Exchange within", `${initial.exchangeWindowDays} days`],
        ["Sale items", initial.allowSaleItemRefunds ? "Can be refunded" : "Exchange only"],
      ]}
    >
      {(close) => <PolicyForm slug={slug} initial={initial} onSaved={close} />}
    </EditableSection>
  );
}
