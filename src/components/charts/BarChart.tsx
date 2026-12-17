"use client";

import dynamic from "next/dynamic";
import { Spinner } from "@/components/ui";

export type { BarChartProps, BarDatum } from "./chart.types";

/*
  Charts are heavy (recharts ≈ 100 kB gz): always lazy-loaded, never in the
  initial bundle (the bundle budget would fail). Colours come from theme tokens.
*/

export const BarChart = dynamic(() => import("./BarChartImpl").then((m) => m.BarChartImpl), { ssr: false, loading: () => <Spinner label="Loading chart" /> });
