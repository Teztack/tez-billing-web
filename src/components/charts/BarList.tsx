import { cn } from "@/lib/cn";

/*
  A ranked list with an inline bar: a real table (so it is also the chart's
  table view), one series in the accent colour, values in text tokens at the
  bar's end. Bars are scaled to the largest row; the bar is decorative.
*/

export interface BarListRow {
  key: string;
  label: string;
  value: number;
  /** The value as shown, e.g. "₹12,345.00" or "3 pieces". */
  display: string;
  /** Optional second column, e.g. "Margin ₹1,200.00". */
  detail?: string;
}

export function BarList({ rows, caption, className }: { rows: BarListRow[]; caption: string; className?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <table className={cn("w-full text-sm", className)}>
      <caption className="sr-only">{caption}</caption>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key} title={`${r.label}: ${r.display}`} className="group">
            <th scope="row" className="w-2/5 py-1.5 pr-3 text-left font-normal text-fg">
              <span className="line-clamp-1">{r.label}</span>
            </th>
            <td className="w-full py-1.5">
              <div className="flex w-full items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 min-w-1 rounded-r-sm bg-primary group-hover:opacity-80"
                  style={{ width: `${Math.max(1, (r.value / max) * 100)}%` }}
                />
              </div>
            </td>
            <td className="whitespace-nowrap py-1.5 pl-3 text-right tabular-nums text-fg">
              {r.display}
              {r.detail ? <span className="block text-xs text-muted">{r.detail}</span> : null}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
