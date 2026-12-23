"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { StoreSettings } from "@/api/retail.types";
import { SettingsIcon } from "@/assets/icons";
import { Button, EmptyState, ErrorState, FormSection, PageHeader, Select, Spinner, Tabs, TextInput, useToast } from "@/components/ui";
import { useMe, useSetPin, useStoreSettings } from "@/hooks/use-billing";
import { useUpdateSettings } from "@/hooks/use-store-admin";
import { ApiError } from "@/lib/api-client";
import { canManage, parsePercent, percentText, ROLE_LABEL } from "@/lib/retail";
import { DeviceSettings } from "./DeviceSettings";
import { EditableSection } from "./EditableSection";
import { ReturnPolicySettings } from "./ReturnPolicySettings";
import { WebsiteSettings } from "./WebsiteSettings";
import { WhatsAppSettings } from "./WhatsAppSettings";

/*
  Store settings (owners / managers), one section per tab (?tab=…, so a link opens the right one): what the
  invoice prints, GST pricing mode, invoice series and discount limits; the return policy; WhatsApp; the
  phones that bill offline; the website; and my approval PIN. Each tab has one form and one save button.
*/

const TABS = [
  { key: "store", label: "Store and GST" },
  { key: "returns", label: "Return policy" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "devices", label: "Devices" },
  { key: "website", label: "Website" },
  { key: "pin", label: "Approval PIN" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

type Form = Record<"legalName" | "gstin" | "stateCode" | "address" | "phone" | "invoicePrefix" | "cashierMax" | "managerMax" | "upiId", string> & {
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
  upiId: s.upiId ?? "",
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
    upiId: f.upiId.trim() || null,
    ...(cashier === null ? {} : { cashierMaxDiscountBp: cashier }),
    ...(manager === null ? {} : { managerMaxDiscountBp: manager }),
  };
}

function StoreForm({ slug, initial, onSaved }: { slug: string; initial: StoreSettings; onSaved: () => void }) {
  const update = useUpdateSettings(slug);
  const toast = useToast();
  const [form, setForm] = useState(() => toForm(initial));
  const field = (key: Exclude<keyof Form, "pricingMode">, label: string, hint?: string) => (
    <TextInput label={label} value={form[key]} onChange={(v) => setForm((f) => ({ ...f, [key]: v }))} hint={hint} />
  );
  function onSubmit(event: FormEvent) {
    event.preventDefault();
    update.mutate(toPatch(form), {
      onSuccess: () => {
        toast("Store settings saved");
        onSaved();
      },
    });
  }
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8" aria-label="Store and GST">
      <FormSection title="Business" description="Printed at the top of every invoice.">
        <div className="grid gap-5 sm:grid-cols-2">
          {field("legalName", "Business name on invoices")}
          {field("phone", "Phone")}
          <div className="sm:col-span-2">{field("address", "Address")}</div>
        </div>
      </FormSection>
      <FormSection title="GST and invoices">
        <div className="grid gap-5 sm:grid-cols-2">
          {field("gstin", "GSTIN", "15 characters, e.g. 33AAACB1234C1Z5")}
          {field("stateCode", "GST state code", "Two digits, e.g. 33 for Tamil Nadu")}
          {field("invoicePrefix", "Invoice prefix", "Up to 4 letters: KRM → KRM/25-26/000001")}
          <Select label="Prices on tags" value={form.pricingMode} onChange={(v) => setForm((f) => ({ ...f, pricingMode: v as Form["pricingMode"] }))}>
            <option value="inclusive">Include GST (usual for clothing)</option>
            <option value="exclusive">GST added on top</option>
          </Select>
        </div>
      </FormSection>
      <FormSection title="Getting paid" description="Your UPI ID: the counter shows a pay QR with the bill amount, and bills with money owed print it.">
        <div className="grid gap-5 sm:grid-cols-2">{field("upiId", "UPI ID (optional)", "e.g. yourstore@okaxis")}</div>
      </FormSection>
      <FormSection title="Discount limits" description="Above these, the counter asks for a manager's or the owner's PIN.">
        <div className="grid gap-5 sm:grid-cols-2">
          {field("cashierMax", "Cashier discount limit (%)")}
          {field("managerMax", "Manager discount limit (%)")}
        </div>
      </FormSection>
      <div className="flex flex-col gap-4">
        {update.error ? <ErrorState message={update.error.message} requestId={update.error instanceof ApiError ? update.error.requestId : undefined} /> : null}
        <div>
          <Button type="submit" isLoading={update.isPending}>
            {update.isPending ? "Saving…" : "Save settings"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function StoreSection({ slug, settings }: { slug: string; settings: StoreSettings }) {
  return (
    <EditableSection
      title="Store and GST"
      description="What the invoice prints, how prices include GST, the invoice series and discount limits."
      summary={[
        ["Business name", settings.legalName],
        ["GSTIN", settings.gstin ?? ""],
        ["State code", settings.stateCode],
        ["Phone", settings.phone],
        ["Address", settings.address],
        ["Invoice prefix", settings.invoicePrefix],
        ["Prices on tags", settings.pricingMode === "inclusive" ? "Include GST" : "GST added on top"],
        ["UPI ID", settings.upiId ?? "Not set: no pay QR"],
        ["Discount limits", `Cashier ${percentText(settings.cashierMaxDiscountBp)}% · manager ${percentText(settings.managerMaxDiscountBp)}%`],
      ]}
    >
      {(close) => <StoreForm slug={slug} initial={settings} onSaved={close} />}
    </EditableSection>
  );
}

const PIN = /^\d{4,8}$/;

function PinForm({ slug, onSaved }: { slug: string; onSaved: () => void }) {
  const setPin = useSetPin(slug);
  const toast = useToast();
  const [pin, setPinText] = useState("");
  return (
    <div className="flex flex-col gap-4">
      <TextInput
        label="My approval PIN (4–8 digits)"
        type="password"
        inputMode="numeric"
        autoComplete="new-password"
        value={pin}
        onChange={setPinText}
        hint="Typed at the counter to approve a discount above a cashier’s limit"
      />
      {setPin.error ? <ErrorState message={setPin.error.message} /> : null}
      <div>
        <Button
          isDisabled={!PIN.test(pin)}
          isLoading={setPin.isPending}
          onPress={() =>
            setPin.mutate(pin, {
              onSuccess: () => {
                toast("PIN set. Use it at the counter from now on.");
                onSaved();
              },
            })
          }
        >
          {setPin.isPending ? "Saving…" : "Set PIN"}
        </Button>
      </div>
    </div>
  );
}

function PinSection({ slug }: { slug: string }) {
  return (
    <EditableSection
      title="Approval PIN"
      description="Your PIN approves a discount or credit above a cashier’s limit at the counter."
      summary={[["Your PIN", "Kept secret: set a new one any time"]]}
      editLabel="Set PIN"
    >
      {(close) => <PinForm slug={slug} onSaved={close} />}
    </EditableSection>
  );
}

const tabOf = (value: string | null): TabKey => TABS.find((t) => t.key === value)?.key ?? "store";

/** What owners and managers can change, one tab at a time. */
function ManagerSettings({ slug, settings }: { slug: string; settings: StoreSettings }) {
  const tab = tabOf(useSearchParams().get("tab"));
  return (
    <div className="flex flex-col gap-8">
      <Tabs label="Settings sections" current={tab} tabs={TABS.map((t) => ({ ...t, href: t.key === "store" ? "/settings" : `/settings?tab=${t.key}` }))} />
      <div className="max-w-3xl">
        {tab === "store" ? <StoreSection slug={slug} settings={settings} /> : null}
        {tab === "returns" ? <ReturnPolicySettings slug={slug} initial={settings} /> : null}
        {tab === "devices" ? <DeviceSettings slug={slug} /> : null}
        {tab === "whatsapp" ? <WhatsAppSettings slug={slug} initial={settings} /> : null}
        {tab === "website" ? <WebsiteSettings slug={slug} /> : null}
        {tab === "pin" ? <PinSection slug={slug} /> : null}
      </div>
    </div>
  );
}

export function SettingsScreen({ slug }: { slug: string }) {
  const settings = useStoreSettings(slug);
  const me = useMe(slug);
  if (settings.isPending || me.isPending) return <Spinner label="Loading settings" />;
  if (!settings.data || !me.data) return <ErrorState message={(settings.error ?? me.error)?.message ?? "Could not load settings"} />;
  return (
    <div>
      <PageHeader title="Settings" description={`Signed in as ${me.data.name} (${ROLE_LABEL[me.data.role]})`} />
      {canManage(me.data.role) ? (
        <ManagerSettings slug={slug} settings={settings.data} />
      ) : (
        <EmptyState title="Only owners and managers can change settings" icon={SettingsIcon}>
          Ask the store owner to change the invoice details, return policy or website.
        </EmptyState>
      )}
    </div>
  );
}
