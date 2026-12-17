"use client";

import { useState, type FormEvent } from "react";
import type { StoreSettings } from "@/api/retail.types";
import { Button, Card, Checkbox, ErrorState, SuccessNotice, TextInput } from "@/components/ui";
import { useUpdateSettings } from "@/hooks/use-store-admin";

/*
  Settings → Return policy: how long customers have for a refund and for an
  exchange, and whether sale items can be refunded (otherwise exchange only).
  The counter's Returns screen applies these automatically.
*/

const DAYS = /^\d{1,3}$/;

export function ReturnPolicySettings({ slug, initial }: { slug: string; initial: StoreSettings }) {
  const update = useUpdateSettings(slug);
  const [returnDays, setReturnDays] = useState(String(initial.returnWindowDays));
  const [exchangeDays, setExchangeDays] = useState(String(initial.exchangeWindowDays));
  const [isSaleRefundable, setIsSaleRefundable] = useState(initial.allowSaleItemRefunds);
  const isValid = DAYS.test(returnDays) && DAYS.test(exchangeDays) && Number(exchangeDays) >= Number(returnDays);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (isValid) update.mutate({ returnWindowDays: Number(returnDays), exchangeWindowDays: Number(exchangeDays), allowSaleItemRefunds: isSaleRefundable });
  }

  return (
    <Card as="section" title="Return policy" description="Applied automatically on the Returns screen.">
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
          {update.isSuccess ? <SuccessNotice>Return policy saved.</SuccessNotice> : null}
          {update.error ? <ErrorState message={update.error.message} /> : null}
          <div>
            <Button type="submit" isDisabled={!isValid} isLoading={update.isPending}>
              {update.isPending ? "Saving…" : "Save policy"}
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}
