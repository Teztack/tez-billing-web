"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Card, ErrorState, PageHeader, TextInput } from "@/components/ui";
import { useCreateCustomer } from "@/hooks/use-customers";
import { ApiError } from "@/lib/api-client";
import { parseRupees } from "@/lib/retail";

/*
  Add a customer before their first bill — usually someone who already owes money from the old udhar book.
  The opening balance is what they owe today; the credit limit caps how much more a cashier can give.
*/

const PHONE = /^[+0-9 ()-]{6,20}$/;
const GSTIN = /^[0-9]{2}[A-Z0-9]{13}$/;

interface Fields {
  phone: string;
  name: string;
  gstin: string;
  opening: string;
  limit: string;
}

/** Empty is 0; anything else must be an amount. */
const optionalPaise = (text: string): number | null => (text.trim() === "" ? 0 : parseRupees(text));

export function customerProblems(f: Fields): Partial<Record<keyof Fields, string>> {
  const gstin = f.gstin.trim().toUpperCase();
  return {
    ...(PHONE.test(f.phone.trim()) ? {} : { phone: "A mobile number, e.g. 98765 43210" }),
    ...(gstin && !GSTIN.test(gstin) ? { gstin: "15 characters, e.g. 33AABCM1234D1Z2" } : {}),
    ...(optionalPaise(f.opening) === null ? { opening: "An amount in rupees, e.g. 2500" } : {}),
    ...(optionalPaise(f.limit) === null ? { limit: "An amount in rupees, e.g. 10000" } : {}),
  };
}

export function CustomerForm({ slug }: { slug: string }) {
  const router = useRouter();
  const create = useCreateCustomer(slug);
  const [fields, setFields] = useState<Fields>({ phone: "", name: "", gstin: "", opening: "", limit: "" });
  const [isTried, setIsTried] = useState(false);
  const set = (key: keyof Fields) => (value: string) => setFields((f) => ({ ...f, [key]: value }));
  const found = customerProblems(fields);
  const shown = isTried ? found : {};

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setIsTried(true);
    if (Object.keys(found).length > 0) return;
    const gstin = fields.gstin.trim().toUpperCase();
    const input = {
      phone: fields.phone.trim(),
      name: fields.name.trim() || undefined,
      gstin: gstin || undefined,
      openingBalanceMinor: optionalPaise(fields.opening) ?? 0,
      creditLimitMinor: optionalPaise(fields.limit) ?? 0,
    };
    create.mutate(input, { onSuccess: (c) => router.push(`/customers/${c.id}`) });
  }

  const error = create.error instanceof ApiError ? create.error : null;
  return (
    <div>
      <PageHeader
        title="Add a customer"
        back={{ href: "/customers", label: "Customers" }}
        description="For someone who already owes money, or who buys on credit."
      />
      <Card as="section" className="max-w-2xl">
        <form onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Add a customer" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput label="Mobile number" type="tel" inputMode="tel" value={fields.phone} onChange={set("phone")} error={shown.phone} isRequired />
            <TextInput label="Name (optional)" value={fields.name} onChange={set("name")} />
          </div>
          <TextInput
            label="GSTIN (optional)"
            value={fields.gstin}
            onChange={set("gstin")}
            error={shown.gstin}
            hint="For business customers who need a B2B invoice"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Owes today (₹, optional)"
              inputMode="decimal"
              value={fields.opening}
              onChange={set("opening")}
              error={shown.opening}
              hint="Udhar from your old book"
            />
            <TextInput
              label="Credit limit (₹, optional)"
              inputMode="decimal"
              value={fields.limit}
              onChange={set("limit")}
              error={shown.limit}
              hint="Empty or 0 = no limit"
            />
          </div>
          {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
          <div>
            <Button type="submit" isLoading={create.isPending}>
              {create.isPending ? "Saving…" : "Save customer"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
