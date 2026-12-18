"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Supplier } from "@/api/admin/purchases.api";
import { DeleteIcon } from "@/assets/icons";
import { Button, Card, ErrorState, SuccessNotice, TextInput } from "@/components/ui";
import { useDeleteSupplier, useUpdateSupplier } from "@/hooks/use-purchases";

/*
  Credit terms (bills are due this many days after their date — applies to bills entered from now on),
  archive or restore, and delete for good when the supplier has no purchases, payments or balance.
*/

const DAYS = /^\d{0,3}$/;

function DeleteSupplier({ slug, supplier }: { slug: string; supplier: Supplier }) {
  const router = useRouter();
  const remove = useDeleteSupplier(slug, supplier.id);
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
      <p className="text-sm text-danger">Delete {supplier.name} for good? Only possible with no purchases, payments or balance.</p>
      {remove.error ? <p className="text-sm font-semibold text-danger">{remove.error.message}</p> : null}
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onPress={() => setIsConfirming(false)}>
          Keep
        </Button>
        <Button
          variant="danger"
          size="sm"
          isLoading={remove.isPending}
          onPress={() => remove.mutate(undefined, { onSuccess: () => router.push("/suppliers") })}
        >
          Yes, delete
        </Button>
      </div>
    </div>
  );
}

export function ManageSupplier({ slug, supplier }: { slug: string; supplier: Supplier }) {
  const update = useUpdateSupplier(slug, supplier.id);
  const [terms, setTerms] = useState(String(supplier.creditTermsDays));

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    update.mutate({ creditTermsDays: Number(terms || 0) });
  }

  return (
    <Card as="section" title="Manage supplier" description="Credit terms, archive or delete.">
      <form onSubmit={onSubmit} className="flex flex-col gap-4" aria-label="Manage supplier" noValidate>
        <TextInput
          label="Credit terms (days)"
          inputMode="numeric"
          value={terms}
          onChange={(v) => DAYS.test(v) && setTerms(v)}
          hint="Bills entered from now on are due this many days after their date; 0 = on delivery"
          className="sm:w-72"
        />
        {update.isSuccess ? <SuccessNotice>Saved.</SuccessNotice> : null}
        {update.error ? <ErrorState message={update.error.message} /> : null}
        <div className="flex flex-wrap items-start gap-2">
          <Button type="submit" variant="secondary" isLoading={update.isPending}>
            Save terms
          </Button>
          <Button variant="ghost" onPress={() => update.mutate({ isArchived: !supplier.isArchived })}>
            {supplier.isArchived ? "Restore" : "Archive"}
          </Button>
          <DeleteSupplier slug={slug} supplier={supplier} />
        </div>
      </form>
    </Card>
  );
}
