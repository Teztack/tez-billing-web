"use client";

import { useState } from "react";
import { findCustomer } from "@/api/account/billing.api";
import type { Customer } from "@/api/retail.types";
import { TextInput } from "@/components/ui";
import { Building2, PhoneIcon, UserIcon } from "@/assets/icons";
import { formatInr } from "@/lib/retail";

/*
  The customer by phone: optional for cash bills, needed for credit and
  WhatsApp bills. A known number fills in the name (and GSTIN) and shows what
  they owe. A business buyer's GSTIN makes it a B2B invoice.
*/

const MIN_PHONE_DIGITS = 10;
const GSTIN = /^[0-9]{2}[A-Z0-9]{13}$/;

/** An error for a GSTIN that is typed but not the right shape (15 characters, starting with the state code). */
export const gstinError = (gstin: string): string | undefined =>
  gstin.trim() === "" || GSTIN.test(gstin.trim()) ? undefined : "15 characters: the 2-digit state code, then the PAN and 3 more";

interface CustomerPanelProps {
  slug: string;
  phone: string;
  name: string;
  gstin: string;
  onChange: (phone: string, name: string) => void;
  onGstin: (gstin: string) => void;
}

export function CustomerPanel({ slug, phone, name, gstin, onChange, onGstin }: CustomerPanelProps) {
  const [known, setKnown] = useState<Customer | null>(null);

  function changePhone(next: string) {
    onChange(next, name);
    setKnown(null);
    if (next.replace(/\D/g, "").length < MIN_PHONE_DIGITS) return;
    findCustomer(slug, next)
      .then((customer) => {
        setKnown(customer);
        if (customer?.name && !name) onChange(next, customer.name);
        if (customer?.gstin && !gstin) onGstin(customer.gstin);
      })
      .catch(() => setKnown(null));
  }

  const hint = known ? `Returning customer${known.creditDueMinor > 0 ? ` · owes ${formatInr(known.creditDueMinor)}` : ""}` : undefined;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextInput label="Phone" icon={PhoneIcon} type="tel" inputMode="tel" value={phone} onChange={changePhone} hint={hint} placeholder="98765 43210" />
      <TextInput label="Name" icon={UserIcon} value={name} onChange={(v) => onChange(phone, v)} placeholder="Walk-in customer" />
      <TextInput
        className="sm:col-span-2"
        label="GSTIN (business buyers)"
        icon={Building2}
        value={gstin}
        onChange={onGstin}
        placeholder="33AAACB1234C1Z5"
        hint="Printed on the invoice for a B2B sale; leave empty for walk-in customers"
        error={gstinError(gstin)}
      />
    </div>
  );
}
