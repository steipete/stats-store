"use client";

import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { useElementSize } from "@/hooks/use-element-size";
import {
  type DistributionPoint,
  chartTooltip,
  seriesColor,
  chartAxis,
  formatChartValue,
} from "@/lib/chart-theme";
import { cn } from "@/lib/utils";

interface ClientBarChartProps {
  className?: string;
  data: DistributionPoint[];
  layout?: "horizontal" | "vertical";
  yAxisWidth?: number;
}

export function ClientBarChart({
  className,
  data,
  layout = "horizontal",
  yAxisWidth = 120,
}: ClientBarChartProps) {
  const isVertical = layout === "vertical";
  const { ref, size } = useElementSize();

  return (
    <div ref={ref} className={cn("w-full", className)} data-testid="bar-chart">
      {size ? (
        <BarChart {...size} data={data} layout={layout} barCategoryGap="28%">
          <CartesianGrid
            stroke="var(--border)"
            strokeOpacity={0.6}
            vertical={isVertical}
            horizontal={!isVertical}
          />
          {isVertical ? (
            <>
              <XAxis type="number" {...chartAxis} tickFormatter={formatChartValue} />
              <YAxis
                type="category"
                dataKey="name"
                width={yAxisWidth}
                {...chartAxis}
                tickMargin={6}
              />
            </>
          ) : (
            <>
              <XAxis dataKey="name" {...chartAxis} tickMargin={8} />
              <YAxis width={yAxisWidth} {...chartAxis} tickFormatter={formatChartValue} />
            </>
          )}
          <Tooltip {...chartTooltip} cursor={{ fill: "var(--accent)", fillOpacity: 0.5 }} />

          <Bar
            dataKey="Users"
            fill={seriesColor(0)}
            radius={3}
            maxBarSize={isVertical ? 14 : 28}
            isAnimationActive
          />
        </BarChart>
      ) : null}
    </div>
  );
}
