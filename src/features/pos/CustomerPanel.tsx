"use client";

import { useState } from "react";
import { findCustomer } from "@/api/account/billing.api";
import type { Customer } from "@/api/retail.types";
import { TextInput } from "@/components/ui";
import { PhoneIcon, UserIcon } from "@/assets/icons";
import { formatInr } from "@/lib/retail";

/*
  The customer by phone: optional for cash bills, needed for credit and
  WhatsApp bills. A known number fills in the name and shows what they owe.
*/

const MIN_PHONE_DIGITS = 10;

interface CustomerPanelProps {
  slug: string;
  phone: string;
  name: string;
  onChange: (phone: string, name: string) => void;
}

export function CustomerPanel({ slug, phone, name, onChange }: CustomerPanelProps) {
  const [known, setKnown] = useState<Customer | null>(null);

  function changePhone(next: string) {
    onChange(next, name);
    setKnown(null);
    if (next.replace(/\D/g, "").length < MIN_PHONE_DIGITS) return;
    findCustomer(slug, next)
      .then((customer) => {
        setKnown(customer);
        if (customer?.name && !name) onChange(next, customer.name);
      })
      .catch(() => setKnown(null));
  }

  const hint = known ? `Returning customer${known.creditDueMinor > 0 ? ` · owes ${formatInr(known.creditDueMinor)}` : ""}` : undefined;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <TextInput label="Phone" icon={<PhoneIcon />} type="tel" inputMode="tel" value={phone} onChange={changePhone} hint={hint} placeholder="98765 43210" />
      <TextInput label="Name" icon={<UserIcon />} value={name} onChange={(v) => onChange(phone, v)} placeholder="Walk-in customer" />
    </div>
  );
}
