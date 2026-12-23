"use client";

import { useState } from "react";
import type { Offer } from "@/api/admin/offers.api";
import { Button, ErrorState, Modal, Segmented, Select, TextInput, useToast } from "@/components/ui";
import { useCreateOffer, useUpdateOffer } from "@/hooks/use-offers";
import { ApiError } from "@/lib/api-client";
import { emptyOfferForm, formOf, KIND_LABEL, toOfferInput, type AppliesTo, type OfferForm, type OfferKind } from "./offer-form";

/*
  Create or change an offer: what it gives, which items, when, and (optionally) a coupon code. The fields
  shown follow the kind of offer. Saving checks the form first and says what is missing. A dialog on Offers.
*/

type Set = (patch: Partial<OfferForm>) => void;

function DiscountFields({ form, set, label }: { form: OfferForm; set: Set; label: string }) {
  return (
    <div className="flex items-end gap-2">
      <TextInput className="flex-1" label={label} inputMode="decimal" value={form.amount} onChange={(amount) => set({ amount })} />
      <Segmented
        label="Discount type"
        value={form.isPercent ? "percent" : "flat"}
        onChange={(v) => set({ isPercent: v === "percent" })}
        options={[
          { value: "percent", label: "%" },
          { value: "flat", label: "₹" },
        ]}
      />
    </div>
  );
}

function RuleFields({ form, set }: { form: OfferForm; set: Set }) {
  switch (form.kind) {
    case "item_discount":
      return <DiscountFields form={form} set={set} label={form.isPercent ? "Percent off" : "Rupees off each piece"} />;
    case "buy_x_get_y":
      return (
        <div className="grid gap-4 sm:grid-cols-3">
          <TextInput label="Buy" inputMode="numeric" value={form.buyQty} onChange={(buyQty) => set({ buyQty })} />
          <TextInput label="Get" inputMode="numeric" value={form.getQty} onChange={(getQty) => set({ getQty })} />
          <TextInput label="% off what they get" inputMode="decimal" value={form.getPercent} onChange={(getPercent) => set({ getPercent })} hint="100 = free" />
        </div>
      );
    case "bundle":
      return (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Pieces" inputMode="numeric" value={form.bundleQty} onChange={(bundleQty) => set({ bundleQty })} />
          <TextInput label="For (₹)" inputMode="decimal" value={form.bundlePrice} onChange={(bundlePrice) => set({ bundlePrice })} />
        </div>
      );
    case "bill_discount":
      return (
        <div className="flex flex-col gap-4">
          <TextInput label="Minimum spend (₹)" inputMode="decimal" value={form.minSpend} onChange={(minSpend) => set({ minSpend })} hint="Blank: any bill" />
          <DiscountFields form={form} set={set} label={form.isPercent ? "Percent off the bill" : "Rupees off the bill"} />
          {form.isPercent ? (
            <TextInput label="Most it takes off (₹, optional)" inputMode="decimal" value={form.maxDiscount} onChange={(maxDiscount) => set({ maxDiscount })} />
          ) : null}
        </div>
      );
  }
}

function TargetFields({ form, set }: { form: OfferForm; set: Set }) {
  if (form.kind === "bill_discount") return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Select label="Applies to" value={form.appliesTo} onChange={(v) => set({ appliesTo: v as AppliesTo })}>
        <option value="all">Every item</option>
        <option value="category">A category</option>
        <option value="brand">A brand</option>
      </Select>
      {form.appliesTo === "all" ? null : (
        <TextInput
          label={form.appliesTo === "brand" ? "Brand" : "Category"}
          value={form.appliesValue}
          onChange={(appliesValue) => set({ appliesValue })}
          placeholder={form.appliesTo === "brand" ? "e.g. Tez" : "e.g. Kurta"}
        />
      )}
    </div>
  );
}

export function OfferEditor({ slug, offer, today, onDone }: { slug: string; offer: Offer | null; today: string; onDone: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState<OfferForm>(() => (offer ? formOf(offer) : emptyOfferForm(today)));
  const [problem, setProblem] = useState<string | null>(null);
  const create = useCreateOffer(slug);
  const update = useUpdateOffer(slug);
  const saving = offer ? update : create;
  const set: Set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const apiError = saving.error instanceof ApiError ? saving.error : null;

  function save() {
    const result = toOfferInput(form);
    if ("error" in result) return setProblem(result.error);
    setProblem(null);
    const done = (message: string) => () => {
      onDone();
      toast(message);
    };
    if (offer) update.mutate({ id: offer.id, input: result.value }, { onSuccess: done("Offer saved") });
    else create.mutate(result.value, { onSuccess: done("Offer created") });
  }

  return (
    <Modal
      isOpen
      onClose={onDone}
      title={offer ? `Change “${offer.name}”` : "New offer"}
      description="Applies by itself at the counter for its dates — or only with a coupon code."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onPress={onDone}>
            Cancel
          </Button>
          <Button isLoading={saving.isPending} onPress={save}>
            {saving.isPending ? "Saving…" : offer ? "Save changes" : "Create offer"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <TextInput label="Name" value={form.name} onChange={(name) => set({ name })} placeholder="e.g. Diwali: 20% off kurtas" hint="Printed on the bill" />
        <Select label="Kind of offer" value={form.kind} onChange={(v) => set({ kind: v as OfferKind })}>
          {Object.entries(KIND_LABEL).map(([kind, label]) => (
            <option key={kind} value={kind}>
              {label}
            </option>
          ))}
        </Select>
        <RuleFields form={form} set={set} />
        <TargetFields form={form} set={set} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Starts" type="date" value={form.startsOn} onChange={(startsOn) => set({ startsOn })} />
          <TextInput label="Ends (optional)" type="date" value={form.endsOn} onChange={(endsOn) => set({ endsOn })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Coupon code (optional)"
            value={form.couponCode}
            onChange={(couponCode) => set({ couponCode })}
            hint="Only applies when typed at the counter"
          />
          {form.couponCode.trim() ? (
            <TextInput label="Uses allowed (optional)" inputMode="numeric" value={form.maxUses} onChange={(maxUses) => set({ maxUses })} />
          ) : null}
        </div>
        {problem ? <p className="text-sm font-medium text-danger">{problem}</p> : null}
        {apiError ? <ErrorState message={apiError.message} requestId={apiError.requestId} /> : null}
      </div>
    </Modal>
  );
}
