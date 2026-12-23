"use client";

import { useId, useState, type FormEvent } from "react";
import type { CashDay } from "@/api/admin/cashbook.api";
import { Button, ErrorState, Modal, TextInput, useToast } from "@/components/ui";
import { useCloseDay } from "@/hooks/use-cashbook";
import { ApiError } from "@/lib/api-client";
import { formatInr, parseRupees } from "@/lib/retail";

/*
  Close the day: count the drawer, say how much goes to the bank, and save. The difference from what the
  books expect shows while typing. The very first close also asks what was in the drawer that morning.
  A dialog on Day close.
*/

/** "Short by ₹50.00" / "Over by ₹20.00" / "Matches the books". */
export function differenceText(differenceMinor: number): string {
  if (differenceMinor < 0) return `Short by ${formatInr(-differenceMinor)}`;
  if (differenceMinor > 0) return `Over by ${formatInr(differenceMinor)}`;
  return "Matches the books";
}

/** Empty is 0 for optional amounts; anything that is not an amount is null. */
const paiseOf = (text: string): number | null => (text.trim() === "" ? 0 : parseRupees(text));

export interface CloseTyped {
  opening: string;
  counted: string;
  deposited: string;
}

/** The form's figures: what is expected (with the typed opening cash on a first close) and what is sendable. */
export function closeFigures(day: Pick<CashDay, "openingCashMinor" | "expectedCashMinor">, typed: CloseTyped) {
  const isFirst = day.openingCashMinor === null;
  const opening = isFirst ? paiseOf(typed.opening) : 0;
  const counted = typed.counted.trim() ? parseRupees(typed.counted) : null;
  const deposited = paiseOf(typed.deposited);
  const isTooMuchDeposited = (deposited ?? 0) > (counted ?? Number.POSITIVE_INFINITY);
  const isReady = [counted, opening, deposited].every((v) => v !== null) && !isTooMuchDeposited;
  return { isFirst, opening: opening ?? 0, counted, deposited: deposited ?? 0, expected: day.expectedCashMinor + (opening ?? 0), isTooMuchDeposited, isReady };
}

export function CloseDayDialog({ slug, day, isOpen, onClose }: { slug: string; day: CashDay; isOpen: boolean; onClose: () => void }) {
  const close = useCloseDay(slug);
  const toast = useToast();
  const formId = useId();
  const [typed, setTyped] = useState<CloseTyped>({ opening: "", counted: "", deposited: "" });
  const [note, setNote] = useState("");
  const f = closeFigures(day, typed);
  const set = (key: keyof CloseTyped) => (value: string) => setTyped((t) => ({ ...t, [key]: value }));

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!f.isReady || f.counted === null) return;
    close.mutate(
      {
        date: day.date,
        countedCashMinor: f.counted,
        depositedMinor: f.deposited || undefined,
        openingCashMinor: f.isFirst ? f.opening : undefined,
        note: note.trim() || undefined,
      },
      {
        onSuccess: () => {
          onClose();
          toast("Day closed");
        },
      },
    );
  }

  const error = close.error instanceof ApiError ? close.error : null;
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Close the day"
      description="Count the cash in the drawer. Once closed, the day's cash figures are kept as they are."
      footer={
        <>
          <Button variant="secondary" onPress={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={formId} isDisabled={!f.isReady} isLoading={close.isPending}>
            {close.isPending ? "Closing…" : "Close the day"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="flex flex-col gap-4" aria-label="Close the day" noValidate>
        {f.isFirst ? (
          <TextInput
            label="Cash in the drawer this morning (₹)"
            inputMode="decimal"
            value={typed.opening}
            onChange={set("opening")}
            hint="Only asked on your first close"
          />
        ) : null}
        <TextInput label="Cash counted now (₹)" inputMode="decimal" value={typed.counted} onChange={set("counted")} isRequired />
        {f.counted === null ? null : (
          <p className="text-sm">
            Expected {formatInr(f.expected)} · <span className="font-semibold">{differenceText(f.counted - f.expected)}</span>
          </p>
        )}
        <TextInput
          label="Taken to the bank (₹, optional)"
          inputMode="decimal"
          value={typed.deposited}
          onChange={set("deposited")}
          error={f.isTooMuchDeposited ? "More than was counted" : undefined}
          hint="The rest stays in the drawer for tomorrow"
        />
        <TextInput label="Note (optional)" value={note} onChange={setNote} placeholder="e.g. ₹50 short, change given twice" />
        {error ? <ErrorState message={error.message} requestId={error.requestId} /> : null}
      </form>
    </Modal>
  );
}
