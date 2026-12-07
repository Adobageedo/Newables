"use client";

import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { seriesColor } from "@/lib/chart/palette";
import { formatTick, formatValue, formatX } from "@/lib/chart/format";
import { hourlyTicks, seriesKey, type ChartRow } from "@/lib/chart/rows";
import type { ChartSpec } from "@/lib/chart/schema";
import { round } from "@/lib/weather/stats";

/**
 * The Recharts part of the weather chart, loaded lazily (next/dynamic): a pure
 * function of the spec. Colours are token references (lib/chart/palette.ts).
 */
export default function WeatherPlot({
  spec,
  rows,
  forecastFrom,
  compact,
  hatchId,
}: {
  spec: ChartSpec;
  rows: ChartRow[];
  forecastFrom: string | null;
  compact: boolean;
  hatchId: string;
}) {
  const { xAxis } = spec;
  const hourly = xAxis.kind === "time" && xAxis.granularity === "hourly";
  const lastX = rows[rows.length - 1]?.x;
  const tick = {
    fill: "var(--muted-foreground)",
    fontSize: 11,
    fontFamily: "var(--font-jetbrains-mono), ui-monospace, monospace",
  };
  const axisTitle = {
    fill: "var(--muted-foreground)",
    fontSize: 11,
  };
  // With two Y axes, the right one takes the colour of its series (DESIGN.md).
  const rightIndex = spec.series.findIndex((s) => s.yAxisId === "right");
  const rightColor =
    rightIndex >= 0 ? seriesColor(rightIndex) : "var(--muted-foreground)";
  const ticks = (count: number) => (compact ? Math.max(3, count - 2) : count);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart
        data={rows}
        margin={{
          top: 24,
          right: rightIndex >= 0 ? 8 : 24,
          bottom: 16,
          left: 8,
        }}
        accessibilityLayer
      >
        <CartesianGrid vertical={false} stroke="var(--border)" />
        {forecastFrom && lastX && (
          <ReferenceArea
            yAxisId="left"
            x1={forecastFrom}
            x2={lastX}
            fill={`url(#${hatchId})`}
            fillOpacity={1}
            ifOverflow="extendDomain"
          />
        )}
        {forecastFrom && (
          <ReferenceLine
            yAxisId="left"
            x={forecastFrom}
            stroke="var(--signal)"
            strokeWidth={1.5}
            label={{
              value: compact ? "prévision →" : "← passé | prévision →",
              position: "top",
              ...axisTitle,
            }}
          />
        )}
        <XAxis
          dataKey="x"
          ticks={hourly ? hourlyTicks(rows) : undefined}
          interval={compact && xAxis.kind === "time" ? 1 : "preserveStartEnd"}
          minTickGap={8}
          tickFormatter={(x: string) => formatTick(x, xAxis)}
          tick={tick}
          stroke="var(--muted-foreground)"
          tickLine
          label={
            compact
              ? undefined
              : {
                  value: xAxis.label,
                  position: "insideBottom",
                  offset: -12,
                  ...axisTitle,
                }
          }
        />
        {spec.yAxes.map((axis) => {
          const color =
            axis.id === "right" ? rightColor : "var(--muted-foreground)";
          return (
            <YAxis
              key={axis.id}
              yAxisId={axis.id}
              orientation={axis.id}
              width={compact ? 40 : 56}
              tickCount={ticks(6)}
              allowDecimals={false}
              tick={{ ...tick, fill: color }}
              stroke={color}
              tickLine
              tickFormatter={(v: number) => formatValue(v, "").trim()}
              label={{
                value: compact ? axis.unit : axis.label,
                angle: axis.id === "left" ? -90 : 90,
                position: axis.id === "left" ? "insideLeft" : "insideRight",
                style: { textAnchor: "middle" },
                ...axisTitle,
                fill: color,
              }}
            />
          );
        })}
        <Tooltip
          cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
          content={({ active, label }) => {
            const row = rows.find((r) => r.x === label);
            if (!active || !row) return null;
            return <PlotTooltip spec={spec} row={row} />;
          }}
        />
        {spec.periods && rows[0]?.gap !== undefined && (
          <Area
            yAxisId={spec.series[0].yAxisId}
            dataKey={(row: ChartRow) => row.gap}
            stroke="none"
            fill="var(--foreground)"
            fillOpacity={0.07}
            isAnimationActive={false}
            activeDot={false}
            legendType="none"
          />
        )}
        {spec.series.map((series, i) => {
          const key = seriesKey(i);
          const color = seriesColor(i);
          const value = (row: ChartRow) => row.values[key];
          const common = {
            yAxisId: series.yAxisId,
            name: series.name,
            isAnimationActive: false,
          };
          const dot = rows.length <= 31 ? { r: 3, fill: color } : false;
          switch (series.type) {
            case "bar":
              return (
                <Bar
                  key={key}
                  {...common}
                  dataKey={value}
                  fill={color}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              );
            case "area":
              return (
                <Area
                  key={key}
                  {...common}
                  dataKey={value}
                  stroke={color}
                  strokeWidth={2}
                  fill={color}
                  fillOpacity={0.15}
                />
              );
            case "range":
              return [
                <Area
                  key={`${key}-band`}
                  {...common}
                  name={`${series.name} (min–max)`}
                  dataKey={(row: ChartRow) => row.bands[key]}
                  stroke="none"
                  fill={color}
                  fillOpacity={0.18}
                  activeDot={false}
                />,
                <Line
                  key={key}
                  {...common}
                  dataKey={value}
                  stroke={color}
                  strokeWidth={2}
                  dot={dot}
                />,
              ];
            default:
              return (
                <Line
                  key={key}
                  {...common}
                  dataKey={value}
                  stroke={color}
                  strokeWidth={2}
                  dot={dot}
                />
              );
          }
        })}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

function PlotTooltip({ spec, row }: { spec: ChartSpec; row: ChartRow }) {
  const [a, b] = [row.values.s0, row.values.s1];
  const unit = spec.series[0].unit;
  return (
    <div className="bg-popover text-popover-foreground shadow-lift rounded-md border px-3 py-2 text-xs">
      <p className="mb-1 font-medium">{formatX(row, spec.xAxis)}</p>
      <ul className="space-y-0.5 font-mono tabular-nums">
        {spec.series.map((series, i) => {
          const band = row.bands[seriesKey(i)];
          return (
            <li key={i} className="flex items-center gap-2">
              <span
                aria-hidden
                className="size-2 rounded-full"
                style={{ background: seriesColor(i) }}
              />
              <span className="text-muted-foreground">{series.name}</span>
              <span className="ml-auto pl-3">
                {formatValue(row.values[seriesKey(i)], series.unit)}
                {band &&
                  ` (${formatValue(band[0], "").trim()} à ${formatValue(band[1], series.unit)})`}
              </span>
            </li>
          );
        })}
        {spec.periods && spec.series.length === 2 && a != null && b != null && (
          <li className="text-muted-foreground flex justify-between border-t pt-0.5">
            <span>Écart</span>
            <span>
              {b - a > 0 ? "+" : ""}
              {formatValue(round(b - a), unit)}
            </span>
          </li>
        )}
      </ul>
    </div>
  );
}
