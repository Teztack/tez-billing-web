import type { ReactNode } from "react";
import { cx } from "./cx";

/*
  A data table for records with several columns to compare (styles, variants, GST by HSN). Rows of one or two
  facts are a List instead. The caption names the table for screen readers; numeric columns right-align with
  tabular figures. `isBare` drops the card frame for a table that already sits inside a Card.

    <Table caption="Styles" columns={[{ label: "Code" }, { label: "Price", isNumeric: true }]}>
      <TableRow><TableCell>KRT-101</TableCell><TableCell isNumeric>₹1,299</TableCell></TableRow>
    </Table>
*/

export interface TableColumn {
  label: string;
  isNumeric?: boolean;
  /** Read by screen readers only (an actions column). */
  isLabelHidden?: boolean;
}

export function Table({ caption, columns, isBare, children }: { caption: string; columns: TableColumn[]; isBare?: boolean; children: ReactNode }) {
  return (
    <div className={cx("overflow-x-auto", !isBare && "rounded-card border border-line bg-surface-raised shadow-card")}>
      <table
        className={cx("w-full text-sm", isBare ? "[&_tr>*:first-child]:pl-0 [&_tr>*:last-child]:pr-0" : "[&_tr>*:first-child]:pl-5 [&_tr>*:last-child]:pr-5")}
      >
        <caption className="sr-only">{caption}</caption>
        <thead className={cx("text-left text-xs text-subtle", !isBare && "bg-surface-sunken")}>
          <tr className="border-b border-line">
            {columns.map((c) => (
              <th key={c.label} scope="col" className={cx("px-4 py-2.5 font-medium whitespace-nowrap", c.isNumeric && "text-right")}>
                {c.isLabelHidden ? <span className="sr-only">{c.label}</span> : c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function TableRow({ children }: { children: ReactNode }) {
  return <tr className="align-top transition-colors hover:bg-surface-sunken/60">{children}</tr>;
}

export function TableCell({ children, isNumeric, isMuted, className }: { children: ReactNode; isNumeric?: boolean; isMuted?: boolean; className?: string }) {
  return <td className={cx("px-4 py-3", isNumeric && "text-right tabular-nums", isMuted ? "text-muted" : "text-fg", className)}>{children}</td>;
}
