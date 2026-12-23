"use client";

import { useState } from "react";
import { findCustomer } from "@/api/account/billing.api";
import type { Customer } from "@/api/retail.types";
import { Building2, Pencil, PhoneIcon, UserIcon } from "@/assets/icons";
import { Badge, Button, Modal, TextArea, TextInput } from "@/components/ui";
import { formatInr } from "@/lib/retail";

/*
  The customer by phone: optional for cash bills, needed for credit and WhatsApp bills. Ten digits look the number
  up by themselves: a returning customer fills in their name and GSTIN and shows what they owe; a new number is
  saved as a customer with the bill. Name and GSTIN (a business buyer's GSTIN makes it a B2B invoice) are in a
  small dialog, so the counter shows one field. The phone box has the id "customer-phone" (shortcut F4).
*/

const MIN_PHONE_DIGITS = 10;
const GSTIN = /^[0-9]{2}[A-Z0-9]{13}$/;
export const CUSTOMER_PHONE_ID = "customer-phone";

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
  address: string;
  onAddress: (address: string) => void;
  /** The customer found for the number (null while unknown), for their usual items. */
  onKnown?: (customer: Customer | null) => void;
}

type Lookup = { state: "none" } | { state: "found"; customer: Customer } | { state: "new" };

const digitsOf = (phone: string) => phone.replace(/\D/g, "").length;

function balanceBadge(customer: Customer) {
  if (customer.creditDueMinor > 0) return <Badge tone="warning">Owes {formatInr(customer.creditDueMinor)}</Badge>;
  if (customer.creditDueMinor < 0) return <Badge>Advance {formatInr(-customer.creditDueMinor)}</Badge>;
  return null;
}

function Summary({ lookup, name, gstin, onEdit }: { lookup: Lookup; name: string; gstin: string; onEdit: () => void }) {
  if (lookup.state === "none") return <p className="text-sm text-muted">Walk-in. Type a phone number for credit, a WhatsApp bill or a B2B invoice.</p>;
  const title = name || (lookup.state === "found" ? lookup.customer.phone : "New customer");
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-surface-sunken px-3 py-2.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
        <UserIcon aria-hidden className="size-4 text-muted" />
        <span className="font-medium text-fg">{title}</span>
        {lookup.state === "found" ? <span className="text-muted">Returning customer</span> : <span className="text-muted">New · saved with this bill</span>}
        {lookup.state === "found" ? balanceBadge(lookup.customer) : null}
        {gstin ? <Badge>GSTIN {gstin}</Badge> : null}
      </div>
      <Button variant="ghost" size="sm" icon={Pencil} onPress={onEdit}>
        {name || gstin ? "Edit details" : "Add name, address or GSTIN"}
      </Button>
    </div>
  );
}

interface DetailsProps {
  isOpen: boolean;
  onClose: () => void;
  name: string;
  gstin: string;
  address: string;
  onName: (v: string) => void;
  onGstin: (v: string) => void;
  onAddress: (v: string) => void;
}

const ADDRESS_MAX = 300;

function DetailsDialog({ isOpen, onClose, name, gstin, address, onName, onGstin, onAddress }: DetailsProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Customer details"
      description="Saved with the customer when the bill is saved."
      size="sm"
      footer={
        <Button onPress={onClose} isDisabled={Boolean(gstinError(gstin))}>
          Done
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <TextInput label="Name" icon={UserIcon} value={name} onChange={onName} placeholder="Walk-in customer" />
        <TextInput
          label="GSTIN (business buyers)"
          icon={Building2}
          value={gstin}
          onChange={onGstin}
          placeholder="33AAACB1234C1Z5"
          hint="Printed on the invoice for a B2B sale; leave empty otherwise"
          error={gstinError(gstin)}
        />
        <TextArea
          label="Address (optional)"
          value={address}
          onChange={(v) => onAddress(v.slice(0, ADDRESS_MAX))}
          rows={2}
          placeholder="Door no., street, area, town"
          hint="Printed on the invoice and kept for next time"
        />
      </div>
    </Modal>
  );
}

export function CustomerPanel({ slug, phone, name, gstin, address, onChange, onGstin, onAddress, onKnown }: CustomerPanelProps) {
  const [lookup, setLookup] = useState<Lookup>({ state: "none" });
  const [isEditing, setIsEditing] = useState(false);

  /** A returning customer fills in what isn't typed yet. */
  function fillFrom(customer: Customer, phoneTyped: string) {
    if (customer.name && !name) onChange(phoneTyped, customer.name);
    if (customer.gstin && !gstin) onGstin(customer.gstin);
    if (customer.address && !address) onAddress(customer.address);
  }

  function changePhone(next: string) {
    onChange(next, name);
    setLookup({ state: "none" });
    onKnown?.(null);
    if (digitsOf(next) < MIN_PHONE_DIGITS) return;
    findCustomer(slug, next)
      .then((customer) => {
        setLookup(customer ? { state: "found", customer } : { state: "new" });
        onKnown?.(customer);
        if (customer) fillFrom(customer, next);
      })
      .catch(() => setLookup({ state: "new" }));
  }

  const shown: Lookup = lookup.state === "none" && digitsOf(phone) >= MIN_PHONE_DIGITS ? { state: "new" } : lookup;
  return (
    <div className="flex flex-col gap-3">
      <TextInput
        id={CUSTOMER_PHONE_ID}
        label="Phone"
        icon={PhoneIcon}
        type="tel"
        inputMode="tel"
        value={phone}
        onChange={changePhone}
        placeholder="98765 43210"
        error={gstinError(gstin) ? "Check the GSTIN in the customer's details" : undefined}
      />
      <Summary lookup={shown} name={name} gstin={gstin} onEdit={() => setIsEditing(true)} />
      <DetailsDialog
        isOpen={isEditing}
        onClose={() => setIsEditing(false)}
        name={name}
        gstin={gstin}
        address={address}
        onName={(v) => onChange(phone, v)}
        onGstin={onGstin}
        onAddress={onAddress}
      />
    </div>
  );
}
