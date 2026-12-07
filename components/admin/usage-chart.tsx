"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { seriesColor } from "@/lib/chart/palette";
import {
  formatShortDay,
  formatTokens,
  type DailyUsage,
} from "@/lib/admin/usage";

const SERIES = [
  { key: "inputTokens", name: "Entrée" },
  { key: "outputTokens", name: "Sortie" },
] as const;

/**
 * Tokens per day, input and output stacked. Loaded lazily (next/dynamic), like
 * the weather plot; colours are the chart tokens in order.
 */
export default function UsageChart({ days }: { days: DailyUsage[] }) {
  const tick = {
    fill: "var(--muted-foreground)",
    fontSize: 11,
    fontFamily: "var(--typeface-mono)",
  };
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={days} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis
          dataKey="date"
          tickFormatter={formatShortDay}
          tick={tick}
          tickLine={false}
          axisLine={{ stroke: "var(--border)" }}
          minTickGap={16}
        />
        <YAxis
          tickFormatter={formatTokens}
          tick={tick}
          tickLine={false}
          axisLine={false}
          width={48}
        />
        <Tooltip
          cursor={{ fill: "var(--muted)" }}
          labelFormatter={(date) => formatShortDay(String(date))}
          formatter={(value) => formatTokens(Number(value))}
          contentStyle={{
            background: "var(--popover)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            fontFamily: "var(--typeface-mono)",
            fontSize: 12,
          }}
        />
        {SERIES.map((s, i) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.name}
            stackId="tokens"
            fill={seriesColor(i)}
            radius={i === SERIES.length - 1 ? [2, 2, 0, 0] : 0}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
