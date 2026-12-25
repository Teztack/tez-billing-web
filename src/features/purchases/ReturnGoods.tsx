"use client";

import { useState } from "react";
import type { Purchase } from "@/api/admin/purchases.api";
import { ReturnsIcon } from "@/assets/icons";
import { Button, cx, ErrorState, inputClass, Modal, Table, TableCell, TableRow, TextInput, useToast } from "@/components/ui";
import { useReturnToSupplier } from "@/hooks/use-purchases";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";

/*
  Send goods back to the supplier (a dialog on the purchase page): how many of each line, and why. Makes a debit
  note at the bill's cost and GST, then closes with a toast.
*/

const DIGITS = /^\d*$/;
const MIN_REASON = 3;
const COLUMNS = [{ label: "Item" }, { label: "Can return", isNumeric: true }, { label: "Return now", isNumeric: true }];

/** Lines with pieces left to send back (none: the purchase page hides the action). */
export const returnableLines = (purchase: Purchase) => purchase.lines.filter((l) => l.qty > l.returnedQty);

function ReturnLines({ lines, qty, onQty }: { lines: Purchase["lines"]; qty: Record<number, string>; onQty: (position: number, value: string) => void }) {
  return (
    <Table caption="Lines that can be returned" columns={COLUMNS} isBare>
      {lines.map((l) => (
        <TableRow key={l.position}>
          <TableCell>{l.description}</TableCell>
          <TableCell isNumeric isMuted>
            {l.qty - l.returnedQty}
          </TableCell>
          <TableCell isNumeric className="py-2">
            <label>
              <span className="sr-only">Pieces of {l.description} to return</span>
              <input
                value={qty[l.position] ?? ""}
                onChange={(e) => DIGITS.test(e.target.value) && onQty(l.position, e.target.value)}
                inputMode="numeric"
                placeholder="0"
                className={cx(inputClass, "min-h-9 w-20 px-2 text-right tabular-nums")}
              />
            </label>
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

export function ReturnGoodsDialog({ slug, purchase, isOpen, onClose }: { slug: string; purchase: Purchase; isOpen: boolean; onClose: () => void }) {
  const send = useReturnToSupplier(slug, purchase.id);
  const toast = useToast();
  const [qty, setQty] = useState<Record<number, string>>({});
  const [reason, setReason] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID());
  const open = returnableLines(purchase);
  const lines = open.map((l) => ({ position: l.position, qty: Number(qty[l.position] || 0), left: l.qty - l.returnedQty })).filter((l) => l.qty > 0);
  const tooMany = lines.find((l) => l.qty > l.left);

  function submit() {
    send.mutate(
      { lines: lines.map(({ position, qty: n }) => ({ position, qty: n })), reason: reason.trim(), idempotencyKey: key },
      {
        onSuccess: (note) => {
          setQty({});
          setReason("");
          setKey(crypto.randomUUID());
          onClose();
          toast(`Debit note ${note.number} for ${formatInr(note.totalMinor)} saved`);
        },
      },
    );
  }

  const error = send.error instanceof ApiError ? send.error : null;
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Return goods to the supplier"
      description="Stock goes out and the amount comes off what you owe them."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button
            icon={ReturnsIcon}
            isDisabled={lines.length === 0 || Boolean(tooMany) || reason.trim().length < MIN_REASON}
            isLoading={send.isPending}
            onPress={submit}
          >
            {send.isPending ? "Saving…" : "Save return"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <ReturnLines lines={open} qty={qty} onQty={(position, value) => setQty((q) => ({ ...q, [position]: value }))} />
        <TextInput
          label="Reason"
          value={reason}
          onChange={setReason}
          placeholder="e.g. Stitching defects"
          error={tooMany ? `Only ${tooMany.left} can be returned from one of the lines` : undefined}
        />
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
      </div>
    </Modal>
  );
}
