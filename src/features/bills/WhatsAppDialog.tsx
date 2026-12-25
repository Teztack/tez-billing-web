"use client";

import { useState } from "react";
import type { BillMessage } from "@/api/account/billing.api";
import { Badge, Button, ErrorState, Modal, Table, TableCell, TableRow, TextInput } from "@/components/ui";
import { useBillMessages, useSendOnWhatsapp } from "@/hooks/use-billing";
import { ApiError } from "@/lib/api-client";

/*
  Send the bill on WhatsApp: the customer gets a message with a link to this invoice. Each send shows how far
  it got — queued, sent, delivered, read — or why it failed. Until the store's WhatsApp number is set up the
  API says so, and that message is shown here.
*/

const STATUS_TEXT: Record<BillMessage["status"], string> = {
  queued: "Sending…",
  sent: "Sent",
  delivered: "Delivered",
  read: "Read",
  failed: "Failed",
};
const COLUMNS = [{ label: "To" }, { label: "When" }, { label: "Status" }];
const PHONE = /^[+0-9 ()-]{8,20}$/;

const whenText = (iso: string) => new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function Sends({ messages }: { messages: BillMessage[] }) {
  if (messages.length === 0) return null;
  return (
    <Table caption="WhatsApp sends" columns={COLUMNS} isBare>
      {messages.map((m) => (
        <TableRow key={m.id}>
          <TableCell className="tabular-nums">+{m.to}</TableCell>
          <TableCell isMuted>
            {whenText(m.createdAt)}
            {m.isAutomatic ? " · automatic" : ""}
          </TableCell>
          <TableCell>
            <Badge>{STATUS_TEXT[m.status]}</Badge>
            {m.error ? <span className="block text-xs text-subtle">{m.error}</span> : null}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

export function WhatsAppDialog({
  slug,
  billId,
  customerPhone,
  isOpen,
  onClose,
}: {
  slug: string;
  billId: string;
  customerPhone: string | null;
  isOpen: boolean;
  onClose: () => void;
}) {
  const messages = useBillMessages(slug, billId);
  const send = useSendOnWhatsapp(slug, billId);
  const [phone, setPhone] = useState(customerPhone ?? "");
  const isValid = PHONE.test(phone.trim());
  const error = send.error instanceof ApiError ? send.error : null;
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Send on WhatsApp" description="The customer gets a message with a link to this bill." size="lg">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <TextInput className="flex-1" label="Customer's mobile" type="tel" inputMode="tel" value={phone} onChange={setPhone} placeholder="98765 43210" />
          <Button isDisabled={!isValid} isLoading={send.isPending} onPress={() => send.mutate(phone.trim())}>
            {send.isPending ? "Sending…" : "Send on WhatsApp"}
          </Button>
        </div>
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
        <Sends messages={messages.data ?? []} />
      </div>
    </Modal>
  );
}
