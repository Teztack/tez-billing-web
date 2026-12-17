export interface BarDatum {
  label: string;
  value: number;
}

export interface BarChartProps {
  data: BarDatum[];
  /** Read to screen readers (charts are images to them) and shown as nothing else. */
  title: string;
  /** Full value text for tooltips, e.g. "₹12,345.00". */
  formatValue?: (value: number) => string;
  /** Short axis ticks, e.g. "₹12K". */
  formatTick?: (value: number) => string;
}
