"use client";

import { useState } from "react";
import type { Purchase } from "@/api/admin/purchases.api";
import { ReturnsIcon } from "@/assets/icons";
import { Button, Card, cx, ErrorState, inputClass, SuccessNotice, Table, TableCell, TableRow, TextInput } from "@/components/ui";
import { useReturnToSupplier } from "@/hooks/use-purchases";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";

/* Send goods back to the supplier: how many of each line, and why. Makes a debit note at the bill's cost and GST. */

const DIGITS = /^\d*$/;
const MIN_REASON = 3;
const COLUMNS = [{ label: "Item" }, { label: "Can return", isNumeric: true }, { label: "Return now", isNumeric: true }];

export function ReturnGoods({ slug, purchase }: { slug: string; purchase: Purchase }) {
  const send = useReturnToSupplier(slug, purchase.id);
  const [qty, setQty] = useState<Record<number, string>>({});
  const [reason, setReason] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID());
  const open = purchase.lines.filter((l) => l.qty > l.returnedQty);
  const lines = open.map((l) => ({ position: l.position, qty: Number(qty[l.position] || 0), left: l.qty - l.returnedQty })).filter((l) => l.qty > 0);
  const tooMany = lines.find((l) => l.qty > l.left);
  if (open.length === 0) return null;

  function submit() {
    send.mutate(
      { lines: lines.map(({ position, qty: n }) => ({ position, qty: n })), reason: reason.trim(), idempotencyKey: key },
      {
        onSuccess: () => {
          setQty({});
          setReason("");
          setKey(crypto.randomUUID());
        },
      },
    );
  }

  const error = send.error instanceof ApiError ? send.error : null;
  return (
    <Card as="section" title="Return goods to the supplier" description="Stock goes out and the amount comes off what you owe them.">
      <div className="flex flex-col gap-5">
        <Table caption="Lines that can be returned" columns={COLUMNS} isBare>
          {open.map((l) => (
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
                    onChange={(e) => DIGITS.test(e.target.value) && setQty((q) => ({ ...q, [l.position]: e.target.value }))}
                    inputMode="numeric"
                    placeholder="0"
                    className={cx(inputClass, "min-h-9 w-20 px-2 text-right tabular-nums")}
                  />
                </label>
              </TableCell>
            </TableRow>
          ))}
        </Table>
        <TextInput
          label="Reason"
          value={reason}
          onChange={setReason}
          placeholder="e.g. Stitching defects"
          error={tooMany ? `Only ${tooMany.left} can be returned from one of the lines` : undefined}
        />
        {send.isSuccess ? (
          <SuccessNotice>
            Debit note {send.data.number} for {formatInr(send.data.totalMinor)} saved.
          </SuccessNotice>
        ) : null}
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
        <div>
          <Button
            icon={ReturnsIcon}
            isDisabled={lines.length === 0 || Boolean(tooMany) || reason.trim().length < MIN_REASON}
            isLoading={send.isPending}
            onPress={submit}
          >
            {send.isPending ? "Saving…" : "Save return"}
          </Button>
        </div>
      </div>
    </Card>
  );
}
