"use client";

import { Bar, CartesianGrid, BarChart as Recharts, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { BarChartProps } from "./chart.types";

/*
  Loaded by BarChart.tsx only. One series in the accent colour (the theme has no
  hues): bars ≤ 24px with a 4px rounded end, hairline horizontal grid, quiet axes,
  a per-bar tooltip. Text uses text tokens, never the bar colour.
*/

const HEIGHT = 240;
const MAX_BAR = 24;
const END_RADIUS = 4;
/** Rounded data end, square at the baseline. */
const RADIUS: [number, number, number, number] = [END_RADIUS, END_RADIUS, 0, 0];
const TICK = { fill: "var(--color-muted)", fontSize: 12 };
const Y_AXIS_WIDTH = 56;

export function BarChartImpl({ data, title, formatValue = String, formatTick = String }: BarChartProps) {
  return (
    <figure aria-label={title} role="img">
      <ResponsiveContainer width="100%" height={HEIGHT}>
        <Recharts data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-line)" strokeWidth={1} />
          <XAxis dataKey="label" tick={TICK} axisLine={false} tickLine={false} interval="preserveStartEnd" />
          <YAxis tick={TICK} axisLine={false} tickLine={false} width={Y_AXIS_WIDTH} tickFormatter={formatTick} />
          <Tooltip
            cursor={{ fill: "var(--color-surface-raised)" }}
            formatter={(value) => [formatValue(Number(value)), ""]}
            separator=""
            contentStyle={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-line)",
              borderRadius: 8,
              color: "var(--color-fg)",
              fontSize: 12,
            }}
            labelStyle={{ color: "var(--color-muted)" }}
          />
          <Bar dataKey="value" fill="var(--color-accent)" maxBarSize={MAX_BAR} radius={RADIUS} isAnimationActive={false} />
        </Recharts>
      </ResponsiveContainer>
    </figure>
  );
}
