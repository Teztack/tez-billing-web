"use client";

import { useState, type ChangeEvent } from "react";
import type { ImportResult } from "@/api/admin/retail-admin.api";
import type { AttributeDefinition } from "@/api/retail.types";
import { Download } from "@/assets/icons";
import { Button, cx, ErrorState, FormSection, inputClass, Modal, Spinner, SuccessNotice, Table, TableCell, TableRow } from "@/components/ui";
import { useCatalogAttributes, useImportCatalog } from "@/hooks/use-store-admin";
import { downloadCsv, parseCsv } from "@/lib/csv";
import { rowsFromCsv, templateHeader, type ImportRow, type RowProblem } from "./import-rows";

/*
  Import items and opening stock from a spreadsheet: get the template, fill it in Excel (one row per size and
  colour), save as CSV, then check the file and import it. Problems are listed by the spreadsheet's row number.
  A sheet over the catalog; Check and Import stay pinned at the bottom.
*/

interface Parsed {
  fileName: string;
  rows: ImportRow[];
  sourceRows: number[];
  problems: RowProblem[];
}

const EXAMPLE = ["KRT01", "Cotton kurta", "6211"];
const PROBLEM_COLUMNS = [{ label: "Row" }, { label: "Problem" }];

function downloadTemplate(defs: AttributeDefinition[]) {
  const header = templateHeader(defs);
  const example = header.map(
    (h, i) => EXAMPLE[i] ?? { MRP: "1299", Price: "999", Cost: "550", Qty: "5", Size: "M", Color: "White", Category: "Kurta" }[h] ?? "",
  );
  downloadCsv("tezretail-items-template.csv", header, [example]);
}

/** The API numbers problems by the rows it was sent; this puts them back on spreadsheet rows. */
const onSheet = (result: ImportResult, sourceRows: readonly number[]): RowProblem[] =>
  result.problems.map((p) => ({ row: sourceRows[p.row - 1] ?? p.row, message: `${p.code}: ${p.message}` }));

function Problems({ problems }: { problems: RowProblem[] }) {
  if (problems.length === 0) return null;
  return (
    <Table caption="Problems to fix in the spreadsheet" columns={PROBLEM_COLUMNS} isBare>
      {problems.map((p, i) => (
        <TableRow key={`${p.row}-${i}`}>
          <TableCell isMuted>{p.row}</TableCell>
          <TableCell>{p.message}</TableCell>
        </TableRow>
      ))}
    </Table>
  );
}

const counts = (r: ImportResult) => `${r.stylesCreated} new styles, ${r.variantsCreated} sizes/colours, ${r.piecesStocked} pieces of opening stock`;

function Outcome({ check, done }: { check: ImportResult | null; done: ImportResult | null }) {
  if (done) {
    return <SuccessNotice>Imported {counts(done)}. They are in the catalog now.</SuccessNotice>;
  }
  if (!check) return null;
  return (
    <p className="text-sm text-fg">
      {check.problems.length === 0 ? `Ready: ${counts(check)}.` : "Fix the rows below, save the file again and choose it again."}
    </p>
  );
}

function FilePicker({ onFile }: { onFile: (event: ChangeEvent<HTMLInputElement>) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-fg">
      Spreadsheet saved as CSV
      <input type="file" accept=".csv,text/csv" onChange={onFile} className={cx(inputClass, "py-2")} />
      <span className="text-xs font-normal text-muted">In Excel: File → Save as → CSV UTF-8. Up to 2,000 rows at a time.</span>
    </label>
  );
}

/** Every problem so far: the file's own, then the check's, then the import's — on spreadsheet rows. */
function allProblems(parsed: Parsed | null, results: Array<ImportResult | null>): RowProblem[] {
  if (!parsed) return [];
  return [...parsed.problems, ...results.flatMap((r) => (r ? onSheet(r, parsed.sourceRows) : []))];
}

/** Ready to import: checked with no problems, nothing wrong in the file, not imported yet. */
const isReady = (parsed: Parsed | null, check: ImportResult | null, done: ImportResult | null) =>
  parsed !== null && parsed.problems.length === 0 && check !== null && check.problems.length === 0 && done === null;

function useImportFlow(slug: string, defs: AttributeDefinition[]) {
  const run = useImportCatalog(slug);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [check, setCheck] = useState<ImportResult | null>(null);
  const [done, setDone] = useState<ImportResult | null>(null);
  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setParsed({ fileName: file.name, ...rowsFromCsv(parseCsv(await file.text()), defs) });
    setCheck(null);
    setDone(null);
  };
  const send = (isDryRun: boolean) => {
    if (parsed) run.mutate({ rows: parsed.rows, isDryRun }, { onSuccess: (result) => (isDryRun ? setCheck(result) : setDone(result)) });
  };
  return { run, parsed, check, done, onFile, send, problems: allProblems(parsed, [check, done]), canImport: isReady(parsed, check, done) };
}

function Actions({ flow, onClose }: { flow: ReturnType<typeof useImportFlow>; onClose: () => void }) {
  const canCheck = flow.parsed !== null && flow.parsed.rows.length > 0 && flow.done === null;
  if (flow.done) return <Button onPress={onClose}>Done</Button>;
  return (
    <>
      <Button variant="secondary" onPress={onClose}>
        Cancel
      </Button>
      <Button
        variant={flow.canImport ? "secondary" : "primary"}
        isDisabled={!canCheck}
        isLoading={flow.run.isPending && !flow.canImport}
        onPress={() => flow.send(true)}
      >
        Check file
      </Button>
      <Button isDisabled={!flow.canImport} isLoading={flow.run.isPending && flow.canImport} onPress={() => flow.send(false)}>
        Import
      </Button>
    </>
  );
}

function ImportBody({ slug, onClose }: { slug: string; onClose: () => void }) {
  const defs = useCatalogAttributes(slug);
  const flow = useImportFlow(slug, defs.data ?? []);
  const { parsed, check, done, run, problems } = flow;
  return (
    <Modal
      isOpen
      onClose={onClose}
      side="right"
      size="lg"
      title="Import items"
      description="Bring in your items and the stock on your shelves from a spreadsheet."
      footer={<Actions flow={flow} onClose={onClose} />}
    >
      {defs.isPending ? (
        <Spinner label="Loading the catalog's attributes" />
      ) : (
        <div className="flex flex-col gap-8">
          <FormSection title="1. Get the template" description="One row per size and colour. Rows with the same code become one style.">
            <div>
              <Button variant="secondary" icon={Download} onPress={() => downloadTemplate(defs.data ?? [])}>
                Download template
              </Button>
            </div>
          </FormSection>
          <FormSection title="2. Choose your file, check it, import it">
            <FilePicker onFile={(e) => void flow.onFile(e)} />
            {parsed ? <p className="text-sm text-muted">{`${parsed.fileName}: ${parsed.rows.length} rows ready to check.`}</p> : null}
            <Outcome check={check} done={done} />
            {run.error ? <ErrorState message={run.error.message} /> : null}
            <Problems problems={problems} />
          </FormSection>
        </div>
      )}
    </Modal>
  );
}

/** "Import items" as a sheet: mounted only while open, so each import starts fresh. */
export function ImportSheet({ slug, isOpen, onClose }: { slug: string; isOpen: boolean; onClose: () => void }) {
  return isOpen ? <ImportBody slug={slug} onClose={onClose} /> : null;
}
