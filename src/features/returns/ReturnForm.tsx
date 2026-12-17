"use client";

import { useState } from "react";
import type { RefundMode, Returnable, ReturnableLine, ReturnReason } from "@/api/account/returns.api";
import { Button, ErrorState, inputClass, Select, Spinner } from "@/components/ui";
import { useCreateReturn, useReturnable, useReturnQuote } from "@/hooks/use-returns";
import { ApiError } from "@/lib/api-client";
import { formatInr } from "@/lib/retail";
import { REASONS, REFUND_LABEL } from "./return-labels";

/*
  Returning from one bill: how many of each line come back (never more than
  are left), why, and how the money goes back — only the options the store's
  policy allows today. The amount comes from the API (the original bill's tax).
*/

function LineRow({ line, qty, onQty }: { line: ReturnableLine; qty: number; onQty: (qty: number) => void }) {
  const left = line.qty - line.returnedQty;
  return (
    <tr className="border-b border-line last:border-b-0">
      <td className="py-2 pr-2">
        <span className="font-medium text-fg">{line.description}</span>
        <span className="block text-xs text-subtle">
          {line.sku} · {formatInr(line.unitPriceMinor)} each{line.isDiscounted ? " · sale item" : ""}
          {line.returnedQty > 0 ? ` · ${line.returnedQty} already returned` : ""}
        </span>
      </td>
      <td className="py-2 text-right">
        <label>
          <span className="sr-only">Pieces of {line.description} to return</span>
          <select value={qty} onChange={(e) => onQty(Number(e.target.value))} disabled={left === 0} className={`${inputClass} w-20`}>
            {Array.from({ length: left + 1 }, (_, n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      </td>
    </tr>
  );
}

function Options({
  modes,
  reason,
  refundMode,
  onReason,
  onMode,
}: {
  modes: RefundMode[];
  reason: ReturnReason;
  refundMode?: RefundMode;
  onReason: (r: ReturnReason) => void;
  onMode: (m: RefundMode) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Select label="Reason" value={reason} onChange={(v) => onReason(v as ReturnReason)}>
        {REASONS.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </Select>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium text-fg">Give back as</legend>
        <div className="flex flex-wrap gap-2">
          {modes.map((m) => (
            <label
              key={m}
              className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-control border px-3 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${refundMode === m ? "border-primary bg-primary text-primary-fg" : "border-line-strong bg-surface-raised text-fg hover:bg-surface-sunken"}`}
            >
              <input type="radio" name="refund-mode" value={m} checked={refundMode === m} onChange={() => onMode(m)} className="sr-only" />
              {REFUND_LABEL[m]}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

interface ReturnFormProps {
  slug: string;
  billId: string;
  onDone: (creditNoteId: string) => void;
}

/** The chosen quantities, reason and refund option, the live quote, and what the policy allows for them. */
function useReturnDraft(slug: string, billId: string, returnable: Returnable) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [reason, setReason] = useState<ReturnReason>("size_issue");
  const [mode, setMode] = useState<RefundMode | undefined>();
  const [key] = useState(() => crypto.randomUUID());
  const lines = Object.entries(qty)
    .filter(([, n]) => n > 0)
    .map(([billLineId, n]) => ({ billLineId, qty: n }));
  const quote = useReturnQuote(slug, billId, lines);
  const refunds = quote.data?.refunds ?? returnable.refunds;
  const refundMode = mode && refunds.modes.includes(mode) ? mode : refunds.modes[0];
  const amountMinor = lines.length > 0 ? (quote.data?.totalMinor ?? 0) : 0;
  return { qty, setQty, reason, setReason, setMode, key, lines, quote, refunds, refundMode, amountMinor };
}

function ErrorLine({ error }: { error: Error | null }) {
  if (!error) return null;
  return <ErrorState message={error.message} requestId={error instanceof ApiError ? error.requestId : undefined} />;
}

const soldText = (days: number) => (days === 0 ? "today" : `${days} days ago`);

function Footer({ amountMinor, canRecord, isRecording, onRecord }: { amountMinor: number; canRecord: boolean; isRecording: boolean; onRecord: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
      <p className="text-sm text-muted">
        To give back <span className="text-lg font-semibold text-fg tabular-nums">{formatInr(amountMinor)}</span>
      </p>
      <Button isDisabled={!canRecord} isLoading={isRecording} onPress={onRecord}>
        {isRecording ? "Recording…" : "Record return"}
      </Button>
    </div>
  );
}

function LoadedForm({ slug, billId, returnable, onDone }: ReturnFormProps & { returnable: Returnable }) {
  const draft = useReturnDraft(slug, billId, returnable);
  const create = useCreateReturn(slug);
  const { refunds, refundMode, amountMinor } = draft;
  const record = () => {
    if (!refundMode) return;
    create.mutate(
      { input: { billId, lines: draft.lines, reason: draft.reason, refundMode }, idempotencyKey: draft.key },
      { onSuccess: (note) => onDone(note.id) },
    );
  };
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted tabular-nums">
        {returnable.bill.invoiceNumber} · sold {soldText(returnable.daysSince)} · {formatInr(returnable.bill.totalMinor)}
      </p>
      <table className="w-full text-sm">
        <caption className="sr-only">Items on the original bill</caption>
        <tbody>
          {returnable.lines.map((l) => (
            <LineRow key={l.billLineId} line={l} qty={draft.qty[l.billLineId] ?? 0} onQty={(n) => draft.setQty((q) => ({ ...q, [l.billLineId]: n }))} />
          ))}
        </tbody>
      </table>
      {refunds.note ? <p className="rounded-control bg-surface-sunken p-3 text-sm text-fg">{refunds.note}</p> : null}
      {refunds.modes.length > 0 ? (
        <Options modes={refunds.modes} reason={draft.reason} refundMode={refundMode} onReason={draft.setReason} onMode={draft.setMode} />
      ) : null}
      <ErrorLine error={create.error ?? draft.quote.error} />
      <Footer amountMinor={amountMinor} canRecord={draft.lines.length > 0 && Boolean(refundMode)} isRecording={create.isPending} onRecord={record} />
    </div>
  );
}

export function ReturnForm({ slug, billId, onDone }: ReturnFormProps) {
  const returnable = useReturnable(slug, billId);
  if (returnable.isPending) return <Spinner label="Loading the bill" />;
  if (!returnable.data) return <ErrorState message={returnable.error?.message ?? "Bill not found"} />;
  return <LoadedForm slug={slug} billId={billId} returnable={returnable.data} onDone={onDone} />;
}
