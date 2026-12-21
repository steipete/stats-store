"use client";

import type { DashboardData } from "@/lib/dashboard/get-dashboard-data";
import { useId } from "react";
import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { useElementSize } from "@/hooks/use-element-size";
import { chartTooltip, seriesColor, chartAxis, formatChartValue } from "@/lib/chart-theme";
import { cn } from "@/lib/utils";

type SeriesPoint = DashboardData[
  | "reports_timeseries"
  | "hourly_activity"
  | "version_adoption"][number];

interface ClientLineChartProps {
  className?: string;
  data: SeriesPoint[];
  index: "date" | "hour";
  categories: string[];
  yAxisWidth?: number;
}

export function ClientLineChart({
  className,
  data,
  index,
  categories,
  yAxisWidth = 48,
}: ClientLineChartProps) {
  const gradientId = useId();
  const { ref, size } = useElementSize();

  return (
    <div ref={ref} className={cn("w-full", className)} data-testid="line-chart">
      {size ? (
        <AreaChart {...size} data={data}>
          <defs>
            {categories.map((category, seriesIndex) => (
              <linearGradient
                key={category}
                id={`${gradientId}-${seriesIndex}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={seriesColor(seriesIndex)} stopOpacity={0.28} />
                <stop offset="100%" stopColor={seriesColor(seriesIndex)} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="var(--border)" strokeOpacity={0.6} vertical={false} />
          <XAxis
            dataKey={index}
            {...chartAxis}
            tickMargin={8}
            minTickGap={32}
            interval="preserveStartEnd"
          />
          <YAxis width={yAxisWidth} {...chartAxis} tickFormatter={formatChartValue} />
          <Tooltip
            {...chartTooltip}
            cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
          />
          {categories.map((category, seriesIndex) => (
            <Area
              key={category}
              type="monotone"
              dataKey={category}
              stroke={seriesColor(seriesIndex)}
              strokeWidth={1.75}
              fill={`url(#${gradientId}-${seriesIndex})`}
              dot={false}
              activeDot={{ r: 3, strokeWidth: 0 }}
              isAnimationActive
            />
          ))}
        </AreaChart>
      ) : null}
    </div>
  );
}
