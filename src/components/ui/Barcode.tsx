import { code128Widths } from "@/lib/code128";

/*
  A Code 128 barcode as SVG (sharp on thermal and laser printers). Bars use the text colour, so it prints
  black on the white label. Quiet zones of 10 modules on each side, as scanners need.
*/

const QUIET_MODULES = 10;
const DEFAULT_HEIGHT = 40;

export function Barcode({ value, height = DEFAULT_HEIGHT, className }: { value: string; height?: number; className?: string }) {
  const widths = code128Widths(value);
  const starts = widths.reduce<number[]>((acc, _w, i) => [...acc, i === 0 ? QUIET_MODULES : (acc[i - 1] ?? 0) + (widths[i - 1] ?? 0)], []);
  const total = widths.reduce((a, w) => a + w, 0) + 2 * QUIET_MODULES;
  return (
    <svg viewBox={`0 0 ${total} ${height}`} preserveAspectRatio="none" role="img" aria-label={`Barcode ${value}`} className={className}>
      <g fill="currentColor">{widths.map((w, i) => (i % 2 === 0 ? <rect key={starts[i]} x={starts[i]} y={0} width={w} height={height} /> : null))}</g>
    </svg>
  );
}
