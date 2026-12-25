"use client";

import { useState, type ChangeEvent } from "react";
import { ReadBillsIcon } from "@/assets/icons";
import { Badge, Button, Card, EmptyState, Modal, PageHeader, Segmented, SuccessNotice, Table, TableCell, TableRow } from "@/components/ui";
import { useStoreSettings } from "@/hooks/use-billing";
import { useSuppliers } from "@/hooks/use-purchases";
import { readBill, readPriceList } from "./bill-text";
import { priceDraft, purchaseDraft } from "./drafts";
import { oldBillDraft, readDuesRegister } from "./old-sales";
import { DuesReview, OldBillReview } from "./OldSalesReview";
import { PriceListReview } from "./PriceListReview";
import { PurchaseReview } from "./PurchaseReview";
import { readDocument } from "./read-document";

/*
  Read bills (owners / managers): photos or PDFs of suppliers' bills, a supplier's price list, old sale bills or a
  dues register from before Tezretail, read in this browser with free OCR (web ADR-0003), then checked before
  anything is saved — a supplier bill becomes a purchase, a price list new catalog items, an old bill an imported
  bill, a dues register customers' opening balances. The files read are a table; "Check" opens one in a sheet.
*/

type Kind = "bills" | "prices" | "old" | "dues";

/** What the file picker says for each kind, and whether several files can be added at once. */
const PICKER: Record<Kind, { label: string; isMany: boolean }> = {
  bills: { label: "Bill photos or PDFs (several at once is fine)", isMany: true },
  prices: { label: "Price list photo or PDF", isMany: false },
  old: { label: "Old sale bills, one bill per photo or PDF (several at once is fine)", isMany: true },
  dues: { label: "Dues register photo or PDF", isMany: false },
};
type Status = "reading" | "ready" | "failed" | "saved";

interface Doc {
  id: string;
  kind: Kind;
  file: File;
  status: Status;
  progress: string;
  lines: string[];
  savedAs?: string;
  error?: string;
}

const ACCEPT = "image/*,application/pdf";
const STATUS_TEXT: Record<Status, string> = { reading: "Reading…", ready: "To check", failed: "Couldn't read", saved: "Saved" };
const todayIso = () => new Date().toLocaleDateString("en-CA");
const KIND_TEXT: Record<Kind, string> = { bills: "Supplier's bill", prices: "Price list", old: "Old sale bill", dues: "Dues register" };
const DOC_COLUMNS = [{ label: "File" }, { label: "What" }, { label: "Status" }, { label: "Action", isLabelHidden: true }];

function useDocuments() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const update = (id: string, patch: Partial<Doc>) => setDocs((all) => all.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  async function add(files: File[], kind: Kind) {
    const added = files.map((file) => ({ id: crypto.randomUUID(), kind, file, status: "reading" as const, progress: "Waiting…", lines: [] }));
    setDocs((all) => [...added, ...all]);
    // One at a time: reading is heavy work for the browser
    for (const doc of added) {
      try {
        const lines = await readDocument(doc.file, (progress) => update(doc.id, { progress }));
        update(doc.id, { status: "ready", lines });
      } catch (err) {
        update(doc.id, { status: "failed", error: err instanceof Error ? err.message : "The file couldn't be read" });
      }
    }
  }

  return { docs, add, update };
}

/** Price lists, old bills and dues registers: each has its own review. */
function OtherReview({ slug, doc }: { slug: string; doc: Doc }) {
  const name = doc.file.name;
  if (doc.kind === "prices") return <PriceListReview slug={slug} initial={priceDraft(readPriceList(doc.lines))} fileName={name} />;
  if (doc.kind === "old") return <OldBillReview slug={slug} initial={oldBillDraft(doc.lines, todayIso())} fileName={name} />;
  return <DuesReview slug={slug} initial={readDuesRegister(doc.lines)} fileName={name} />;
}

/** The review of one file, in its sheet. */
function Review({ slug, doc, onSaved }: { slug: string; doc: Doc; onSaved: (savedAs: string) => void }) {
  const store = useStoreSettings(slug);
  const suppliers = useSuppliers(slug, { pageSize: 100 });
  if (doc.status === "saved") return <SuccessNotice>{`${doc.file.name}: saved as ${doc.savedAs ?? "a purchase"}.`}</SuccessNotice>;
  if (doc.kind !== "bills") return <OtherReview slug={slug} doc={doc} />;
  if (!suppliers.data || !store.data) return null;
  const draft = purchaseDraft(readBill(doc.lines), { suppliers: suppliers.data.data, storeGstin: store.data.gstin, today: todayIso() });
  return <PurchaseReview slug={slug} initial={draft} suppliers={suppliers.data.data} fileName={doc.file.name} onSaved={onSaved} />;
}

function StatusCell({ doc }: { doc: Doc }) {
  if (doc.status === "reading") {
    return (
      <span role="status" className="text-sm text-muted">
        {doc.progress}
      </span>
    );
  }
  return (
    <span className="flex flex-col gap-1">
      <Badge tone={doc.status === "failed" ? "danger" : doc.status === "saved" ? "success" : "neutral"}>{STATUS_TEXT[doc.status]}</Badge>
      {doc.status === "failed" ? <span className="text-xs text-danger">{doc.error ?? "couldn't be read"}</span> : null}
      {doc.status === "saved" && doc.savedAs ? <span className="text-xs text-subtle">as {doc.savedAs}</span> : null}
    </span>
  );
}

function Documents({ docs, onOpen }: { docs: Doc[]; onOpen: (id: string) => void }) {
  return (
    <Table caption="Files read" columns={DOC_COLUMNS}>
      {docs.map((doc) => (
        <TableRow key={doc.id}>
          <TableCell className="max-w-64 truncate font-medium">{doc.file.name}</TableCell>
          <TableCell isMuted>{KIND_TEXT[doc.kind]}</TableCell>
          <TableCell>
            <StatusCell doc={doc} />
          </TableCell>
          <TableCell className="py-2 text-right">
            {doc.status === "ready" ? (
              <Button size="sm" onPress={() => onOpen(doc.id)} label={`Check ${doc.file.name}`}>
                Check
              </Button>
            ) : null}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

/** Which file's check is open. A file read on its own (the usual case) opens as soon as it is ready. */
function useOpenDoc(docs: Doc[]) {
  const [openId, setOpenId] = useState<string | null>(null);
  const picked = docs.find((d) => d.id === openId) ?? null;
  const onlyReady = docs.length === 1 && docs[0]?.status === "ready" ? docs[0] : null;
  const shown = picked ?? (openId === null ? onlyReady : null);
  return { shown, open: setOpenId, close: () => setOpenId(shown ? `closed-${shown.id}` : null) };
}

function ReviewSheet({ slug, doc, onClose, onSaved }: { slug: string; doc: Doc | null; onClose: () => void; onSaved: (doc: Doc, savedAs: string) => void }) {
  return (
    <Modal
      isOpen={doc !== null}
      onClose={onClose}
      side="right"
      size="xl"
      title={doc ? `Check ${KIND_TEXT[doc.kind].toLowerCase()}` : ""}
      description={doc ? `${doc.file.name}: nothing is saved until you say so.` : undefined}
    >
      {doc ? <Review key={doc.id} slug={slug} doc={doc} onSaved={(savedAs) => onSaved(doc, savedAs)} /> : null}
    </Modal>
  );
}

function AddFiles({ onFiles }: { onFiles: (files: File[], kind: Kind) => void }) {
  const [kind, setKind] = useState<Kind>("bills");
  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (files.length > 0) onFiles(files, kind);
  }
  return (
    <Card as="section" title="Add files">
      <div className="flex flex-col gap-4">
        <Segmented
          label="What are you reading?"
          value={kind}
          onChange={setKind}
          options={[
            { value: "bills", label: "Suppliers' bills" },
            { value: "prices", label: "A price list" },
            { value: "old", label: "Old sale bills" },
            { value: "dues", label: "A dues register" },
          ]}
        />
        <label className="flex flex-col gap-1.5 text-sm font-medium text-fg">
          {PICKER[kind].label}
          <input type="file" accept={ACCEPT} multiple={PICKER[kind].isMany} onChange={onChange} className="text-sm" />
        </label>
        <p className="text-xs text-subtle">Clear, straight photos in good light read best. A PDF from billing software is read exactly.</p>
      </div>
    </Card>
  );
}

export function BillReaderScreen({ slug }: { slug: string }) {
  const { docs, add, update } = useDocuments();
  const sheet = useOpenDoc(docs);
  return (
    <div>
      <PageHeader title="Read bills" description="Photos or PDFs, read on this computer. You check every line before anything is saved." />
      <div className="flex flex-col gap-6">
        <AddFiles onFiles={(files, kind) => void add(files, kind)} />
        {docs.length === 0 ? (
          <EmptyState title="Nothing read yet" icon={ReadBillsIcon}>
            Add a supplier&apos;s bill to turn it into a purchase, or a price list to add items to your catalog.
          </EmptyState>
        ) : (
          <Documents docs={docs} onOpen={sheet.open} />
        )}
        <ReviewSheet
          slug={slug}
          doc={sheet.shown}
          onClose={sheet.close}
          onSaved={(doc, savedAs) => {
            update(doc.id, { status: "saved", savedAs });
            sheet.close();
          }}
        />
      </div>
    </div>
  );
}
