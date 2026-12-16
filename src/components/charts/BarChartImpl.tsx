"use client";

import { Bar, BarChart as Recharts, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { BarDatum } from "./chart.types";

const HEIGHT = 240;

/** Loaded by BarChart.tsx only. `title` is read to screen readers (charts are images to them). */
export function BarChartImpl({ data, title }: { data: BarDatum[]; title: string }) {
  return (
    <figure aria-label={title} role="img">
      <ResponsiveContainer width="100%" height={HEIGHT}>
        <Recharts data={data}>
          <XAxis dataKey="label" stroke="var(--color-muted)" />
          <YAxis stroke="var(--color-muted)" />
          <Tooltip />
          <Bar dataKey="value" fill="var(--color-accent)" />
        </Recharts>
      </ResponsiveContainer>
    </figure>
  );
}
