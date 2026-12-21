"use client";

import { Cell, Pie, PieChart, Tooltip } from "recharts";
import { useElementSize } from "@/hooks/use-element-size";
import { valueFormatter } from "@/lib/formatters";
import { type DistributionPoint, chartTooltip, seriesColor } from "@/lib/chart-theme";
import { cn } from "@/lib/utils";

interface ClientDonutChartProps {
  className?: string;
  data: DistributionPoint[];
}

const LEGEND_LIMIT = 6;

export function ClientDonutChart({ className, data }: ClientDonutChartProps) {
  const { ref, size } = useElementSize();

  const total = data.reduce((sum, row) => sum + row.Users, 0);

  return (
    <div className={cn("flex w-full flex-col", className)} data-testid="donut-chart">
      <div ref={ref} className="min-h-0 w-full flex-1">
        {size ? (
          <PieChart {...size}>
            <Tooltip {...chartTooltip} />
            <Pie
              data={data}
              dataKey="Users"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="68%"
              outerRadius="92%"
              paddingAngle={3}
              cornerRadius={3}
              stroke="none"
              isAnimationActive
            >
              {data.map((_, sliceIndex) => (
                <Cell key={String(sliceIndex)} fill={seriesColor(sliceIndex)} />
              ))}
            </Pie>
          </PieChart>
        ) : null}
      </div>
      {total > 0 ? (
        <ul className="mt-4 space-y-1.5 text-xs">
          {data.slice(0, LEGEND_LIMIT).map((row, sliceIndex) => {
            const value = row.Users;
            const share = Math.round((value / total) * 100);
            return (
              <li key={row.name} className="flex items-center gap-2 text-muted-foreground">
                <span
                  aria-hidden
                  className="h-2 w-2 shrink-0 rounded-[2px]"
                  style={{ backgroundColor: seriesColor(sliceIndex) }}
                />
                <span className="min-w-0 flex-1 truncate">{row.name}</span>
                <span className="tabular-nums text-foreground">{valueFormatter(value)}</span>
                <span className="w-9 text-right tabular-nums">{share}%</span>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
