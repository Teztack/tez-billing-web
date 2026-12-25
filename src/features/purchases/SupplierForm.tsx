"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Button, ErrorState, Modal, TextArea, TextInput, useToast } from "@/components/ui";
import { useCreateSupplier } from "@/hooks/use-purchases";
import { ApiError } from "@/lib/api-client";
import { parseRupees } from "@/lib/retail";

/*
  Add a supplier: name, contact, GSTIN (its first two digits give the state, which decides CGST+SGST or IGST
  on their bills) and what you already owe them today (the opening balance). A dialog over the supplier list.
*/

const GSTIN = /^[0-9]{2}[A-Z0-9]{13}$/;
const STATE = /^[0-9]{2}$/;

interface Fields {
  name: string;
  contactName: string;
  phone: string;
  gstin: string;
  stateCode: string;
  address: string;
  opening: string;
  terms: string;
}

const EMPTY: Fields = { name: "", contactName: "", phone: "", gstin: "", stateCode: "", address: "", opening: "", terms: "" };
const MAX_TERMS = 365;

function problems(f: Fields): Partial<Record<keyof Fields, string>> {
  const gstin = f.gstin.trim().toUpperCase();
  const opening = f.opening.trim() ? parseRupees(f.opening) : 0;
  return {
    ...(gstin && !GSTIN.test(gstin) ? { gstin: "15 characters, e.g. 33AAACA1234A1Z5" } : {}),
    ...(f.stateCode.trim() && !STATE.test(f.stateCode.trim()) ? { stateCode: "Two digits, e.g. 33 for Tamil Nadu" } : {}),
    ...(opening === null ? { opening: "Type an amount in rupees, e.g. 25000" } : {}),
    ...(f.terms.trim() && !(/^\d+$/.test(f.terms.trim()) && Number(f.terms) <= MAX_TERMS) ? { terms: "Days, e.g. 30" } : {}),
  };
}

function toInput(f: Fields) {
  const gstin = f.gstin.trim().toUpperCase();
  return {
    name: f.name.trim(),
    contactName: f.contactName.trim() || undefined,
    phone: f.phone.trim() || undefined,
    gstin: gstin || undefined,
    stateCode: f.stateCode.trim() || (gstin ? gstin.slice(0, 2) : undefined),
    address: f.address.trim() || undefined,
    openingBalanceMinor: f.opening.trim() ? (parseRupees(f.opening) ?? 0) : undefined,
    creditTermsDays: f.terms.trim() ? Number(f.terms) : undefined,
  };
}

type Problems = Partial<Record<keyof Fields, string>>;

function SupplierFields({
  fields,
  set,
  shown,
  isTouched,
}: {
  fields: Fields;
  set: (key: keyof Fields) => (v: string) => void;
  shown: Problems;
  isTouched: boolean;
}) {
  return (
    <>
      <TextInput
        label="Name"
        value={fields.name}
        onChange={set("name")}
        isRequired
        placeholder="e.g. Tiruppur Knits"
        error={isTouched && !fields.name.trim() ? "Give the supplier a name" : undefined}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput label="Contact person (optional)" value={fields.contactName} onChange={set("contactName")} />
        <TextInput label="Phone (optional)" type="tel" inputMode="tel" value={fields.phone} onChange={set("phone")} />
        <TextInput label="GSTIN (optional)" value={fields.gstin} onChange={set("gstin")} error={shown.gstin} placeholder="33AAACA1234A1Z5" />
        <TextInput
          label="State code (optional)"
          inputMode="numeric"
          value={fields.stateCode}
          onChange={set("stateCode")}
          error={shown.stateCode}
          hint="Taken from the GSTIN when left empty"
        />
      </div>
      <TextArea label="Address (optional)" value={fields.address} onChange={set("address")} rows={2} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput
          label="Opening balance (₹, optional)"
          inputMode="decimal"
          value={fields.opening}
          onChange={set("opening")}
          error={shown.opening}
          hint="What you already owe this supplier today"
        />
        <TextInput
          label="Credit terms (days, optional)"
          inputMode="numeric"
          value={fields.terms}
          onChange={set("terms")}
          error={shown.terms}
          hint="Their bills are due this many days later; 0 = on delivery"
        />
      </div>
    </>
  );
}

interface SupplierFormDialogProps {
  slug: string;
  isOpen: boolean;
  onClose: () => void;
  /** The name typed in a supplier picker ("Add “Erode Mills”"). */
  initialName?: string;
  /** Picked straight into the form that asked, instead of opening the new supplier's page. */
  onCreated?: (supplier: { id: string; name: string }) => void;
}

export function SupplierFormDialog({ slug, isOpen, onClose, initialName, onCreated }: SupplierFormDialogProps) {
  const router = useRouter();
  const toast = useToast();
  const formId = useId();
  const create = useCreateSupplier(slug);
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [isTouched, setIsTouched] = useState(false);
  useEffect(() => {
    if (isOpen && initialName) setFields({ ...EMPTY, name: initialName });
  }, [isOpen, initialName]);
  const set = (key: keyof Fields) => (value: string) => setFields((f) => ({ ...f, [key]: value }));
  const found = problems(fields);
  const shown = isTouched ? found : {};

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setIsTouched(true);
    if (!fields.name.trim() || Object.keys(found).length > 0) return;
    create.mutate(toInput(fields), {
      onSuccess: (supplier) => {
        setFields(EMPTY);
        setIsTouched(false);
        toast(`Supplier ${supplier.name} added`);
        if (onCreated) {
          onCreated(supplier);
          onClose();
        } else router.push(`/suppliers/${supplier.id}`);
      },
    });
  }

  const error = create.error instanceof ApiError ? create.error : null;
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add a supplier"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} isLoading={create.isPending}>
            {create.isPending ? "Saving…" : "Save supplier"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Add a supplier" noValidate>
        <SupplierFields fields={fields} set={set} shown={shown} isTouched={isTouched} />
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
      </form>
    </Modal>
  );
}
