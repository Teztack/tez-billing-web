"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CreditNote } from "@/api/account/returns.api";
import { PlusIcon, ReturnsIcon } from "@/assets/icons";
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Modal,
  PageHeader,
  Pagination,
  Table,
  TableCell,
  TableLink,
  TableRow,
  TableSkeleton,
  useToast,
  type TableColumn,
} from "@/components/ui";
import { useCreditNotes } from "@/hooks/use-returns";
import { useUrlDialog, useUrlState } from "@/hooks/use-url-state";
import { pageOfRows } from "@/lib/paging";
import { formatInr } from "@/lib/retail";
import { FindBill } from "./FindBill";
import { REFUND_LABEL } from "./return-labels";
import { ReturnForm } from "./ReturnForm";

/*
  Returns and exchanges: the recent credit notes as a table (paged here; the API sends the latest 50), and
  "New return" opens a sheet (?new=1): find the original bill, choose what comes back, and record it as a GST
  credit note.
*/

const DEFAULTS = { page: "1" };
const COLUMNS: TableColumn[] = [
  { label: "Credit note" },
  { label: "Date", isWide: true },
  { label: "Refund" },
  { label: "Left to use", isNumeric: true, isWide: true },
  { label: "Total", isNumeric: true },
];

const dateText = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { dateStyle: "medium" });

function NoteRow({ n }: { n: CreditNote }) {
  return (
    <TableRow>
      <TableCell>
        <TableLink href={`/returns/${n.id}`}>{n.number}</TableLink>
      </TableCell>
      <TableCell isMuted isWide className="whitespace-nowrap">
        {dateText(n.createdAt)}
      </TableCell>
      <TableCell isMuted>{REFUND_LABEL[n.refundMode]}</TableCell>
      <TableCell isNumeric isWide>
        {n.balanceMinor > 0 ? formatInr(n.balanceMinor) : <Badge>Used</Badge>}
      </TableCell>
      <TableCell isNumeric className="font-medium">
        {formatInr(n.totalMinor)}
      </TableCell>
    </TableRow>
  );
}

function RecentNotes({ slug, page, onPage, onNew }: { slug: string; page: number; onPage: (p: number) => void; onNew: () => void }) {
  const { data, error, isPending } = useCreditNotes(slug);
  if (isPending) return <TableSkeleton caption="Recent credit notes" columns={COLUMNS} />;
  if (error) return <ErrorState message={error.message} />;
  if (data.length === 0) {
    return (
      <EmptyState
        title="No returns yet"
        icon={ReturnsIcon}
        action={
          <Button icon={PlusIcon} onPress={onNew}>
            New return
          </Button>
        }
      >
        Credit notes you issue appear here, ready to print or use for an exchange.
      </EmptyState>
    );
  }
  const { rows, info } = pageOfRows(data, page);
  return (
    <Table caption="Recent credit notes" columns={COLUMNS} footer={<Pagination label="Credit notes" info={info} onPage={onPage} />}>
      {rows.map((n) => (
        <NoteRow key={n.id} n={n} />
      ))}
    </Table>
  );
}

function NewReturnSheet({ slug, isOpen, onClose }: { slug: string; isOpen: boolean; onClose: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [billId, setBillId] = useState<string | null>(null);
  const close = () => {
    setBillId(null);
    onClose();
  };
  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      side="right"
      size="lg"
      title="New return"
      description="Scan or type the invoice number, or the customer's phone. Then choose what comes back."
    >
      <div className="flex flex-col gap-5">
        <FindBill slug={slug} onPick={setBillId} />
        {billId ? (
          <ReturnForm
            key={billId}
            slug={slug}
            billId={billId}
            onDone={(id) => {
              toast("Credit note saved");
              router.push(`/returns/${id}`);
            }}
          />
        ) : null}
      </div>
    </Modal>
  );
}

export function ReturnsScreen({ slug }: { slug: string }) {
  const url = useUrlState(DEFAULTS);
  const dialog = useUrlDialog("new");
  const page = Math.max(1, Number(url.get("page")) || 1);
  return (
    <div>
      <PageHeader
        title="Returns and exchanges"
        description="Find the bill, choose what comes back, refund it or give a credit note for an exchange."
        actions={
          <Button icon={PlusIcon} onPress={dialog.open}>
            New return
          </Button>
        }
      />
      <NewReturnSheet slug={slug} isOpen={dialog.isOpen} onClose={dialog.close} />
      <RecentNotes slug={slug} page={page} onPage={(p) => url.set({ page: String(p) })} onNew={dialog.open} />
    </div>
  );
}
