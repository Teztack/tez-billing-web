import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "./cx";
import { Skeleton } from "./States";

/*
  A data table for records with several columns to compare (bills, styles, customers, GST by HSN). The caption names
  the table for screen readers; numeric columns right-align with tabular figures. `isBare` drops the card frame for a
  table that already sits inside a Card or a dialog. `footer` sits under the rows inside the frame (the Pagination).

    <Table caption="Styles" columns={[{ label: "Code" }, { label: "Price", isNumeric: true }]} footer={<Pagination … />}>
      <TableRow><TableCell><TableLink href="/catalog/1">KRT-101</TableLink></TableCell><TableCell isNumeric>₹1,299</TableCell></TableRow>
    </Table>

  A TableLink makes the whole row open its record (Cmd-click works); buttons and menus in the row stay clickable.
*/

export interface TableColumn {
  label: string;
  isNumeric?: boolean;
  /** Read by screen readers only (an actions column). */
  isLabelHidden?: boolean;
  /** Hidden on phones: a column that can wait for the detail page. */
  isWide?: boolean;
}

export function Table({
  caption,
  columns,
  isBare,
  footer,
  children,
}: {
  caption: string;
  columns: TableColumn[];
  isBare?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={cx(!isBare && "overflow-hidden rounded-card border border-line bg-surface-raised shadow-card")}>
      <div className="overflow-x-auto">
        <table
          className={cx("w-full text-sm", isBare ? "[&_tr>*:first-child]:pl-0 [&_tr>*:last-child]:pr-0" : "[&_tr>*:first-child]:pl-5 [&_tr>*:last-child]:pr-5")}
        >
          <caption className="sr-only">{caption}</caption>
          <thead className={cx("text-left text-xs text-subtle", !isBare && "bg-surface-sunken")}>
            <tr className="border-b border-line">
              {columns.map((c) => (
                <th
                  key={c.label}
                  scope="col"
                  className={cx("px-4 py-2.5 font-medium whitespace-nowrap", c.isNumeric && "text-right", c.isWide && "hidden md:table-cell")}
                >
                  {c.isLabelHidden ? <span className="sr-only">{c.label}</span> : c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">{children}</tbody>
        </table>
      </div>
      {footer ? <div className={cx("border-t border-line py-3", isBare ? "" : "px-5")}>{footer}</div> : null}
    </div>
  );
}

export function TableRow({ children, isSelected }: { children: ReactNode; isSelected?: boolean }) {
  return (
    <tr
      className={cx(
        "relative align-top transition-colors duration-150 hover:bg-surface-sunken/60",
        "[&_button]:relative [&_button]:z-10 [&_input]:relative [&_input]:z-10 [&_select]:relative [&_select]:z-10",
        isSelected && "bg-surface-sunken/60",
      )}
    >
      {children}
    </tr>
  );
}

export function TableCell({
  children,
  isNumeric,
  isMuted,
  isWide,
  className,
}: {
  children?: ReactNode;
  isNumeric?: boolean;
  isMuted?: boolean;
  /** Hidden on phones (matches the column's isWide). */
  isWide?: boolean;
  className?: string;
}) {
  return (
    <td className={cx("px-4 py-3", isNumeric && "text-right tabular-nums", isMuted ? "text-muted" : "text-fg", isWide && "hidden md:table-cell", className)}>
      {children}
    </td>
  );
}

/** The row's main link: the whole row opens it. Buttons, inputs and menus in the row stay on top of it. */
export function TableLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="font-medium text-fg after:absolute after:inset-0 hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-accent focus-visible:after:ring-inset"
    >
      {children}
    </Link>
  );
}

const SKELETON_ROWS = 5;

/** Placeholder rows while a table loads, in the table's own frame so nothing jumps when the rows arrive. */
export function TableSkeleton({ caption, columns, rows = SKELETON_ROWS }: { caption: string; columns: TableColumn[]; rows?: number }) {
  return (
    <div aria-busy="true">
      <Table caption={`${caption} (loading)`} columns={columns}>
        {Array.from({ length: rows }, (_, r) => (
          <TableRow key={r}>
            {columns.map((c) => (
              <TableCell key={c.label} isWide={c.isWide}>
                <Skeleton className={cx("h-4", c.isNumeric ? "ml-auto w-16" : "w-28")} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </Table>
    </div>
  );
}
