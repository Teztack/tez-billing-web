"use client";

import { useState, type FormEvent } from "react";
import type { StoreSettings } from "@/api/retail.types";
import { Button, Card, ErrorState, TextInput } from "@/components/ui";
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
      <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2" aria-label="Return policy">
        <TextInput label="Refund within (days)" inputMode="numeric" value={returnDays} onChange={setReturnDays} hint="Cash, UPI or card back" />
        <TextInput
          label="Exchange within (days)"
          inputMode="numeric"
          value={exchangeDays}
          onChange={setExchangeDays}
          hint="A credit note to spend"
          error={isValid ? undefined : "Whole days; exchange window at least the refund window"}
        />
        <label className="flex items-center gap-2 text-sm text-fg sm:col-span-2">
          <input type="checkbox" checked={isSaleRefundable} onChange={(e) => setIsSaleRefundable(e.target.checked)} className="size-4 accent-accent" />
          Items sold at a discount can be refunded (otherwise exchange only)
        </label>
        <div className="flex items-center gap-3 sm:col-span-2">
          <Button type="submit" isDisabled={!isValid || update.isPending}>
            {update.isPending ? "Saving…" : "Save policy"}
          </Button>
          {update.isSuccess ? (
            <p role="status" className="text-sm text-fg">
              Saved.
            </p>
          ) : null}
        </div>
        {update.error ? <ErrorState message={update.error.message} /> : null}
      </form>
    </Card>
  );
}
