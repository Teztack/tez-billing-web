"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Customer } from "@/api/retail.types";
import { DeleteIcon } from "@/assets/icons";
import { Button, Card, ErrorState, SuccessNotice, TextInput } from "@/components/ui";
import { useDeleteCustomer, useUpdateCustomer } from "@/hooks/use-customers";
import { parseRupees, rupeesText } from "@/lib/retail";

/*
  Owners and managers: change a customer's name, credit limit and opening balance (udhar carried over —
  changing it moves what they owe by the same amount), archive or restore them, or delete them for good
  when they have no bills, payments or balance.
*/

const optionalPaise = (text: string): number | null => (text.trim() === "" ? 0 : parseRupees(text));

function DeleteCustomer({ slug, customer }: { slug: string; customer: Customer }) {
  const router = useRouter();
  const remove = useDeleteCustomer(slug, customer.id);
  const [isConfirming, setIsConfirming] = useState(false);
  if (!isConfirming) {
    return (
      <Button variant="ghost" icon={DeleteIcon} onPress={() => setIsConfirming(true)}>
        Delete
      </Button>
    );
  }
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-control border border-line-strong bg-danger-soft p-4">
      <p className="text-sm text-danger">Delete {customer.name || customer.phone} for good? Only possible when they have no bills, payments or balance.</p>
      {remove.error ? <p className="text-sm font-semibold text-danger">{remove.error.message}</p> : null}
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onPress={() => setIsConfirming(false)}>
          Keep
        </Button>
        <Button
          variant="danger"
          size="sm"
          isLoading={remove.isPending}
          onPress={() => remove.mutate(undefined, { onSuccess: () => router.push("/customers") })}
        >
          Yes, delete
        </Button>
      </div>
    </div>
  );
}

export function ManageCustomer({ slug, customer }: { slug: string; customer: Customer }) {
  const update = useUpdateCustomer(slug, customer.id);
  const [name, setName] = useState(customer.name);
  const [limit, setLimit] = useState(customer.creditLimitMinor ? rupeesText(customer.creditLimitMinor) : "");
  const [opening, setOpening] = useState(customer.openingBalanceMinor ? rupeesText(customer.openingBalanceMinor) : "");
  const limitPaise = optionalPaise(limit);
  const openingPaise = optionalPaise(opening);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (limitPaise === null || openingPaise === null) return;
    update.mutate({ name: name.trim(), creditLimitMinor: limitPaise, openingBalanceMinor: openingPaise });
  }

  return (
    <Card as="section" title="Manage customer" description="Credit limit, udhar carried over from the old book, archive or delete.">
      <form onSubmit={onSubmit} className="flex flex-col gap-4" aria-label="Manage customer" noValidate>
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
        {update.isSuccess ? <SuccessNotice>Saved.</SuccessNotice> : null}
        {update.error ? <ErrorState message={update.error.message} /> : null}
        <div className="flex flex-wrap items-start gap-2">
          <Button type="submit" variant="secondary" isLoading={update.isPending}>
            Save changes
          </Button>
          <Button variant="ghost" onPress={() => update.mutate({ isArchived: !customer.isArchived })}>
            {customer.isArchived ? "Restore" : "Archive"}
          </Button>
          <DeleteCustomer slug={slug} customer={customer} />
        </div>
      </form>
    </Card>
  );
}
