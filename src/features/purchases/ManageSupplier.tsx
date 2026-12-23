"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import type { Supplier } from "@/api/admin/purchases.api";
import { Button, ConfirmDialog, ErrorState, Modal, TextInput, useToast } from "@/components/ui";
import { useDeleteSupplier, useUpdateSupplier } from "@/hooks/use-purchases";

/*
  Credit terms (bills are due this many days after their date, for bills entered from now on) in a dialog, and
  delete for good when the supplier has no purchases, payments or balance (asked first). Archive and restore are
  one click in the supplier page's more menu.
*/

const DAYS = /^\d{0,3}$/;

export function DeleteSupplierDialog({ slug, supplier, isOpen, onClose }: { slug: string; supplier: Supplier; isOpen: boolean; onClose: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const remove = useDeleteSupplier(slug, supplier.id);
  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      title={`Delete ${supplier.name}?`}
      description="For good. Only possible with no purchases, payments or balance; otherwise archive them."
      confirmLabel="Delete supplier"
      cancelLabel="Keep"
      isLoading={remove.isPending}
      error={remove.error?.message}
      onConfirm={() =>
        remove.mutate(undefined, {
          onSuccess: () => {
            toast("Supplier deleted");
            router.push("/suppliers");
          },
        })
      }
    />
  );
}

export function SupplierTermsDialog({ slug, supplier, isOpen, onClose }: { slug: string; supplier: Supplier; isOpen: boolean; onClose: () => void }) {
  const update = useUpdateSupplier(slug, supplier.id);
  const toast = useToast();
  const formId = useId();
  const [terms, setTerms] = useState(String(supplier.creditTermsDays));

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    update.mutate(
      { creditTermsDays: Number(terms || 0) },
      {
        onSuccess: () => {
          onClose();
          toast("Credit terms saved");
        },
      },
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Credit terms"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} isLoading={update.isPending}>
            Save terms
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="flex flex-col gap-4" aria-label="Credit terms" noValidate>
        <TextInput
          label="Credit terms (days)"
          inputMode="numeric"
          value={terms}
          onChange={(v) => DAYS.test(v) && setTerms(v)}
          hint="Bills entered from now on are due this many days after their date; 0 = on delivery"
        />
        {update.error ? <ErrorState message={update.error.message} /> : null}
      </form>
    </Modal>
  );
}
