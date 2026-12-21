import { valueFormatter } from "@/lib/formatters";

export type DistributionPoint = { name: string; Users: number };

const CHART_PALETTE = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

export function seriesColor(index: number) {
  return CHART_PALETTE[index % CHART_PALETTE.length];
}

function toNumber(value: unknown): number {
  if (typeof value === "number") {
    return value;
  }
  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

const contentStyle = {
  background: "var(--tooltip-bg)",
  border: "1px solid var(--border)",
  borderRadius: 6,
  boxShadow: "0 8px 24px -8px rgb(0 0 0 / 0.4)",
  fontFamily: "var(--font-mono)",
  fontSize: 12,
  padding: "8px 12px",
};

const labelStyle = {
  color: "var(--tooltip-foreground)",
  fontWeight: 600,
  marginBottom: 2,
};

const itemStyle = {
  color: "var(--tooltip-foreground)",
  opacity: 0.85,
  padding: 0,
};

export function formatChartValue(value: unknown) {
  return valueFormatter(toNumber(value));
}

export const chartTooltip = {
  formatter: formatChartValue,
  contentStyle,
  labelStyle,
  itemStyle,
};

const chartAxisTick = {
  fill: "var(--muted-foreground)",
  fontFamily: "var(--font-mono)",
  fontSize: 11,
} as const;

export const chartAxis = { tick: chartAxisTick, tickLine: false, axisLine: false };
