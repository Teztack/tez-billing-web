"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import type { Customer } from "@/api/retail.types";
import { Button, ConfirmDialog, ErrorState, Modal, TextInput, useToast } from "@/components/ui";
import { useDeleteCustomer, useUpdateCustomer } from "@/hooks/use-customers";
import { parseRupees, rupeesText } from "@/lib/retail";

/*
  Owners and managers: change a customer's name, credit limit and opening balance (udhar carried over —
  changing it moves what they owe by the same amount) in a dialog; archive or restore them; or delete them for
  good when they have no bills, payments or balance (asked first).
*/

const optionalPaise = (text: string): number | null => (text.trim() === "" ? 0 : parseRupees(text));

export function DeleteCustomerDialog({ slug, customer, isOpen, onClose }: { slug: string; customer: Customer; isOpen: boolean; onClose: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const remove = useDeleteCustomer(slug, customer.id);
  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Delete ${customer.name || customer.phone}?`}
      description="For good. Only possible when they have no bills, payments or balance; otherwise archive them."
      confirmLabel="Delete customer"
      cancelLabel="Keep"
      isLoading={remove.isPending}
      error={remove.error?.message}
      onConfirm={() =>
        remove.mutate(undefined, {
          onSuccess: () => {
            toast("Customer deleted");
            router.push("/customers");
          },
        })
      }
    />
  );
}

export function EditCustomerDialog({ slug, customer, isOpen, onClose }: { slug: string; customer: Customer; isOpen: boolean; onClose: () => void }) {
  const update = useUpdateCustomer(slug, customer.id);
  const toast = useToast();
  const formId = useId();
  const [name, setName] = useState(customer.name);
  const [limit, setLimit] = useState(customer.creditLimitMinor ? rupeesText(customer.creditLimitMinor) : "");
  const [opening, setOpening] = useState(customer.openingBalanceMinor ? rupeesText(customer.openingBalanceMinor) : "");
  const limitPaise = optionalPaise(limit);
  const openingPaise = optionalPaise(opening);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (limitPaise === null || openingPaise === null) return;
    update.mutate(
      { name: name.trim(), creditLimitMinor: limitPaise, openingBalanceMinor: openingPaise },
      {
        onSuccess: () => {
          onClose();
          toast("Customer saved");
        },
      },
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit customer"
      description="Name, credit limit and udhar carried over from the old book."
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} isLoading={update.isPending}>
            Save changes
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="flex flex-col gap-4" aria-label="Edit customer" noValidate>
        <TextInput label="Name" value={name} onChange={setName} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Credit limit (₹)"
            inputMode="decimal"
            value={limit}
            onChange={setLimit}
            hint="Empty or 0 = no limit"
            error={limitPaise === null ? "An amount in rupees" : undefined}
          />
          <TextInput
            label="Opening balance (₹)"
            inputMode="decimal"
            value={opening}
            onChange={setOpening}
            hint="Changing it changes what they owe"
            error={openingPaise === null ? "An amount in rupees" : undefined}
          />
        </div>
        {update.error ? <ErrorState message={update.error.message} /> : null}
      </form>
    </Modal>
  );
}
