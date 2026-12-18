"use client";

import { useState, type FormEvent } from "react";
import type { StoreSettings } from "@/api/retail.types";
import { Button, Card, Checkbox, ErrorState, SuccessNotice } from "@/components/ui";
import { useUpdateSettings } from "@/hooks/use-store-admin";

/*
  Settings → WhatsApp: whether each bill goes to the customer on WhatsApp as soon as it is saved. Bills can
  always be sent by hand from the bill's page. Nothing is sent until the store's WhatsApp number is set up.
*/

export function WhatsAppSettings({ slug, initial }: { slug: string; initial: StoreSettings }) {
  const update = useUpdateSettings(slug);
  const [isAutoSend, setIsAutoSend] = useState(initial.whatsappAutoSend);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    update.mutate({ whatsappAutoSend: isAutoSend });
  }

  return (
    <Card as="section" title="WhatsApp" description="The customer gets a message with a link to their bill.">
      <form onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="WhatsApp">
        <Checkbox
          label="Send every bill on WhatsApp automatically"
          hint="When the customer's mobile is on the bill. You can always send one by hand from the bill's page."
          isChecked={isAutoSend}
          onChange={setIsAutoSend}
        />
        <div className="flex flex-col gap-4">
          {update.isSuccess ? <SuccessNotice>WhatsApp setting saved.</SuccessNotice> : null}
          {update.error ? <ErrorState message={update.error.message} /> : null}
          <div>
            <Button type="submit" isLoading={update.isPending}>
              {update.isPending ? "Saving…" : "Save"}
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}
