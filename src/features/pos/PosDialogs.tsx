"use client";

import { useState, type Dispatch } from "react";
import type { Payment, Quote, StoreSettings } from "@/api/retail.types";
import { BillingIcon, Pencil } from "@/assets/icons";
import { Button, EmptyState, Modal } from "@/components/ui";
import { useTenant } from "@/context/tenant-context";
import { InvoiceDocument } from "@/features/shared/invoice/InvoiceDocument";
import { invoiceFromQuote } from "@/features/shared/invoice/invoice-view";
import { useStaff } from "@/hooks/use-customers";
import type { CartAction, CartState } from "./cart-state";
import { SaleDetails } from "./SaleDetails";

/* The counter's dialogs: the live GST invoice preview, and who served the customer with a note for the invoice. */

export function SaleDetailsButton({ slug, cart, dispatch }: { slug: string; cart: CartState; dispatch: Dispatch<CartAction> }) {
  const [isOpen, setIsOpen] = useState(false);
  const staff = useStaff(slug);
  const person = staff.data?.find((s) => s.userId === cart.salespersonUserId)?.name ?? "the cashier";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
      <p className="min-w-0 text-sm text-muted">
        Served by <span className="font-medium text-fg">{person}</span>
        {cart.notes ? <span className="block truncate">Note: {cart.notes}</span> : null}
      </p>
      <Button variant="ghost" size="sm" icon={Pencil} onPress={() => setIsOpen(true)}>
        Salesperson and note
      </Button>
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Sale details"
        description="Who served the customer, and a note for the invoice."
        footer={<Button onPress={() => setIsOpen(false)}>Done</Button>}
      >
        <SaleDetails
          slug={slug}
          salespersonUserId={cart.salespersonUserId}
          notes={cart.notes}
          onSalesperson={(userId) => dispatch({ type: "salesperson", userId })}
          onNotes={(notes) => dispatch({ type: "notes", notes })}
        />
      </Modal>
    </div>
  );
}

export interface PreviewProps {
  cart: CartState;
  priced?: Quote;
  store?: StoreSettings;
  payments: Payment[];
}

export function PreviewDialog({ slug, cart, priced, store, payments, isOpen, onClose }: PreviewProps & { slug: string; isOpen: boolean; onClose: () => void }) {
  const site = useTenant();
  const staff = useStaff(slug);
  const staffName = staff.data?.find((s) => s.userId === cart.salespersonUserId)?.name ?? null;
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Invoice preview" description="The GST invoice as it will print. Nothing is saved yet." size="xl">
      {priced && store ? (
        <InvoiceDocument
          view={invoiceFromQuote(priced, {
            buyerName: cart.customerName,
            buyerPhone: cart.customerPhone,
            buyerGstin: cart.customerGstin,
            buyerAddress: cart.customerAddress,
            notes: cart.notes,
            salesperson: staffName,
            placeOfSupply: store.stateCode,
            payments,
          })}
          store={store}
          storeName={site.name}
        />
      ) : (
        <EmptyState title="Nothing to preview yet" icon={BillingIcon}>
          The GST invoice appears here as you add items.
        </EmptyState>
      )}
    </Modal>
  );
}
