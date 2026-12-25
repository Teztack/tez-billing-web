"use client";

import { useState } from "react";
import type { StoreSettings } from "@/api/retail.types";
import { Card, Checkbox, ErrorState, useToast } from "@/components/ui";
import { useUpdateSettings } from "@/hooks/use-store-admin";

/*
  Settings → WhatsApp: whether each bill goes to the customer on WhatsApp as soon as it is saved — saved the moment
  it is ticked. Bills can always be sent by hand from the bill's page. Nothing is sent until the store's WhatsApp
  number is set up.
*/

export function WhatsAppSettings({ slug, initial }: { slug: string; initial: StoreSettings }) {
  const update = useUpdateSettings(slug);
  const toast = useToast();
  const [isAutoSend, setIsAutoSend] = useState(initial.whatsappAutoSend);

  function change(isOn: boolean) {
    setIsAutoSend(isOn);
    update.mutate(
      { whatsappAutoSend: isOn },
      {
        onSuccess: () => toast(isOn ? "Bills now go on WhatsApp by themselves" : "Bills are sent on WhatsApp only by hand"),
        onError: () => setIsAutoSend(!isOn),
      },
    );
  }

  return (
    <Card as="section" title="WhatsApp" description="The customer gets a message with a link to their bill.">
      <div className="flex flex-col gap-4">
        <Checkbox
          label="Send every bill on WhatsApp automatically"
          hint="When the customer's mobile is on the bill. You can always send one by hand from the bill's page."
          isChecked={isAutoSend}
          onChange={change}
        />
        {update.error ? <ErrorState message={update.error.message} /> : null}
      </div>
    </Card>
  );
}
