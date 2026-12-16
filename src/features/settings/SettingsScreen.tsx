"use client";

import { useState, type FormEvent } from "react";
import type { StoreSettings } from "@/api/retail.types";
import { Button, ErrorState, Spinner, TextInput } from "@/components/ui";
import { useMe, useSetPin, useStoreSettings } from "@/hooks/use-billing";
import { useUpdateSettings } from "@/hooks/use-store-admin";
import { canManage, parsePercent, percentText, ROLE_LABEL } from "@/lib/retail";

/*
  Store settings (owners / managers): what the invoice prints, GST pricing
  mode, invoice series and discount limits per role; and my approval PIN.
*/

type Form = Record<"legalName" | "gstin" | "stateCode" | "address" | "phone" | "invoicePrefix" | "cashierMax" | "managerMax", string> & {
  pricingMode: StoreSettings["pricingMode"];
};

const toForm = (s: StoreSettings): Form => ({
  legalName: s.legalName,
  gstin: s.gstin ?? "",
  stateCode: s.stateCode,
  address: s.address,
  phone: s.phone,
  invoicePrefix: s.invoicePrefix,
  pricingMode: s.pricingMode,
  cashierMax: percentText(s.cashierMaxDiscountBp),
  managerMax: percentText(s.managerMaxDiscountBp),
});

function toPatch(f: Form): Partial<StoreSettings> {
  const cashier = parsePercent(f.cashierMax);
  const manager = parsePercent(f.managerMax);
  return {
    legalName: f.legalName,
    ...(f.gstin.trim() ? { gstin: f.gstin.trim() } : {}),
    stateCode: f.stateCode,
    address: f.address,
    phone: f.phone,
    invoicePrefix: f.invoicePrefix,
    pricingMode: f.pricingMode,
    ...(cashier === null ? {} : { cashierMaxDiscountBp: cashier }),
    ...(manager === null ? {} : { managerMaxDiscountBp: manager }),
  };
}

function SettingsForm({ slug, initial }: { slug: string; initial: StoreSettings }) {
  const update = useUpdateSettings(slug);
  const [form, setForm] = useState(() => toForm(initial));
  const field = (key: Exclude<keyof Form, "pricingMode">, label: string, hint?: string) => (
    <TextInput label={label} value={form[key]} onChange={(v) => setForm((f) => ({ ...f, [key]: v }))} hint={hint} />
  );
  function onSubmit(event: FormEvent) {
    event.preventDefault();
    update.mutate(toPatch(form));
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2" aria-label="Store settings">
      {field("legalName", "Business name on invoices")}
      {field("gstin", "GSTIN", "15 characters, e.g. 33AAACB1234C1Z5")}
      {field("stateCode", "GST state code", "Two digits, e.g. 33 for Tamil Nadu")}
      {field("phone", "Phone")}
      {field("address", "Address")}
      {field("invoicePrefix", "Invoice prefix", "Up to 4 letters: KRM → KRM/25-26/000001")}
      {field("cashierMax", "Cashier discount limit (%)")}
      {field("managerMax", "Manager discount limit (%)")}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-fg">Prices on tags</span>
        <select
          value={form.pricingMode}
          onChange={(e) => setForm((f) => ({ ...f, pricingMode: e.target.value as Form["pricingMode"] }))}
          className="min-h-11 rounded-card border border-line bg-surface px-2 text-fg"
        >
          <option value="inclusive">Include GST (usual for clothing)</option>
          <option value="exclusive">GST added on top</option>
        </select>
      </label>
      <div className="flex items-end gap-2 sm:col-span-2">
        <Button type="submit" isDisabled={update.isPending}>
          {update.isPending ? "Saving…" : "Save settings"}
        </Button>
        {update.isSuccess ? (
          <p role="status" className="text-fg">
            Saved.
          </p>
        ) : null}
      </div>
      {update.error ? <ErrorState message={update.error.message} /> : null}
    </form>
  );
}

function PinForm({ slug }: { slug: string }) {
  const setPin = useSetPin(slug);
  const [pin, setPinText] = useState("");
  return (
    <div className="flex items-end gap-2">
      <TextInput
        className="flex-1"
        label="My approval PIN (4–8 digits)"
        type="password"
        inputMode="numeric"
        value={pin}
        onChange={setPinText}
        hint="Typed at the counter to approve a discount above a cashier's limit"
      />
      <Button isDisabled={!/^\d{4,8}$/.test(pin) || setPin.isPending} onPress={() => setPin.mutate(pin, { onSuccess: () => setPinText("") })}>
        Set PIN
      </Button>
      {setPin.isSuccess ? (
        <p role="status" className="text-fg">
          PIN set.
        </p>
      ) : null}
    </div>
  );
}

export function SettingsScreen({ slug }: { slug: string }) {
  const settings = useStoreSettings(slug);
  const me = useMe(slug);
  if (settings.isPending || me.isPending) return <Spinner label="Loading settings" />;
  if (!settings.data || !me.data) return <ErrorState message={(settings.error ?? me.error)?.message ?? "Could not load settings"} />;
  return (
    <section aria-labelledby="settings-heading" className="flex flex-col gap-6">
      <h1 id="settings-heading" className="text-2xl font-semibold text-fg">
        Settings
      </h1>
      <p className="text-muted">
        Signed in as {me.data.name} ({ROLE_LABEL[me.data.role]})
      </p>
      {canManage(me.data.role) ? (
        <SettingsForm slug={slug} initial={settings.data} />
      ) : (
        <p className="text-fg">Only owners and managers can change store settings.</p>
      )}
      {canManage(me.data.role) ? <PinForm slug={slug} /> : null}
    </section>
  );
}
