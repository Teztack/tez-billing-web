"use client";

import { useState, type ChangeEvent } from "react";
import { ReadBillsIcon } from "@/assets/icons";
import { Badge, Card, EmptyState, ErrorState, PageHeader, Segmented, SuccessNotice } from "@/components/ui";
import { useStoreSettings } from "@/hooks/use-billing";
import { useSuppliers } from "@/hooks/use-purchases";
import { readBill, readPriceList } from "./bill-text";
import { priceDraft, purchaseDraft } from "./drafts";
import { PriceListReview } from "./PriceListReview";
import { PurchaseReview } from "./PurchaseReview";
import { readDocument } from "./read-document";

/*
  Read bills (owners / managers): photos or PDFs of suppliers' bills, or a supplier's price list, read in this
  browser with free OCR (web ADR-0003), then checked before anything is saved — a bill becomes a purchase, a price
  list new catalog items. Several bills can be read one after another.
*/

type Kind = "bills" | "prices";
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

function DocumentCard({ slug, doc, onSaved }: { slug: string; doc: Doc; onSaved: (savedAs: string) => void }) {
  const store = useStoreSettings(slug);
  const suppliers = useSuppliers(slug, { pageSize: 100 });
  if (doc.status === "reading") {
    return (
      <Card as="section" title={doc.file.name}>
        <p className="text-sm text-muted" role="status">
          {doc.progress}
        </p>
      </Card>
    );
  }
  if (doc.status === "failed") return <ErrorState message={`${doc.file.name}: ${doc.error ?? "couldn't be read"}`} />;
  if (doc.status === "saved") return <SuccessNotice>{`${doc.file.name}: saved as ${doc.savedAs ?? "a purchase"}.`}</SuccessNotice>;
  if (doc.kind === "prices") return <PriceListReview slug={slug} initial={priceDraft(readPriceList(doc.lines))} fileName={doc.file.name} />;
  if (!suppliers.data || !store.data) return null;
  const draft = purchaseDraft(readBill(doc.lines), { suppliers: suppliers.data.data, storeGstin: store.data.gstin, today: todayIso() });
  return <PurchaseReview slug={slug} initial={draft} suppliers={suppliers.data.data} fileName={doc.file.name} onSaved={onSaved} />;
}

export function BillReaderScreen({ slug }: { slug: string }) {
  const [kind, setKind] = useState<Kind>("bills");
  const { docs, add, update } = useDocuments();
  function onFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (files.length > 0) void add(files, kind);
  }
  return (
    <div>
      <PageHeader title="Read bills" description="Photos or PDFs, read on this computer. You check every line before anything is saved." />
      <div className="flex flex-col gap-6">
        <Card as="section" title="Add files">
          <div className="flex flex-col gap-4">
            <Segmented
              label="What are you reading?"
              value={kind}
              onChange={setKind}
              options={[
                { value: "bills", label: "Suppliers' bills" },
                { value: "prices", label: "A price list" },
              ]}
            />
            <label className="flex flex-col gap-1.5 text-sm font-medium text-fg">
              {kind === "bills" ? "Bill photos or PDFs (several at once is fine)" : "Price list photo or PDF"}
              <input type="file" accept={ACCEPT} multiple={kind === "bills"} onChange={onFiles} className="text-sm" />
            </label>
            <p className="text-xs text-subtle">Clear, straight photos in good light read best. A PDF from billing software is read exactly.</p>
          </div>
        </Card>
        {docs.length === 0 ? (
          <EmptyState title="Nothing read yet" icon={ReadBillsIcon}>
            Add a supplier&apos;s bill to turn it into a purchase, or a price list to add items to your catalog.
          </EmptyState>
        ) : (
          docs.map((doc) => (
            <div key={doc.id} className="flex flex-col gap-2">
              <Badge tone={doc.status === "failed" ? "danger" : doc.status === "saved" ? "success" : "neutral"}>{STATUS_TEXT[doc.status]}</Badge>
              <DocumentCard slug={slug} doc={doc} onSaved={(savedAs) => update(doc.id, { status: "saved", savedAs })} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
