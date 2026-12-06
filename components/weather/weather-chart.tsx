"use client";

import dynamic from "next/dynamic";
import { memo, useEffect, useId, useMemo, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { seriesColor } from "@/lib/chart/palette";
import {
  describeChart,
  forecastStart,
  formatValue,
  formatX,
  mergeSeries,
  seriesKey,
} from "@/lib/chart/rows";
import type { ChartSpec } from "@/lib/chart/schema";
import { cn } from "@/lib/utils";

// Recharts only loads once a chart is shown.
const WeatherPlot = dynamic(() => import("./weather-plot"), {
  ssr: false,
  loading: () => <Skeleton className="size-full" />,
});

/** Under 480px of container width: compact chart (DESIGN.md, Mobile). */
function useCompact() {
  const ref = useRef<HTMLElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setCompact(entry.contentRect.width < 480),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, compact };
}

/** Pure renderer of a ChartSpec: card, figures, plot, provenance, data table. */
export const WeatherChart = memo(function WeatherChart({
  spec,
}: {
  spec: ChartSpec;
}) {
  const rows = useMemo(() => mergeSeries(spec), [spec]);
  // Hatching only marks a switch: a chart that is forecast from its first
  // point says so in the legend instead.
  const forecastFrom = forecastStart(spec, rows);
  const allForecast = forecastFrom !== null && forecastFrom === rows[0]?.x;
  const hatchFrom = allForecast ? null : forecastFrom;
  const { ref, compact } = useCompact();
  const hatchId = `forecast-hatch-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <figure
      ref={ref}
      aria-label={describeChart(spec)}
      className="bg-card shadow-soft my-3 rounded-lg border p-4"
    >
      <h3 className="text-base font-semibold">{spec.title}</h3>
      {spec.periods && <PeriodFigures spec={spec} compact={compact} />}
      <Legend
        spec={spec}
        firstX={rows[0]?.x}
        hatched={hatchFrom !== null}
        hatchId={hatchId}
      />

      <svg width="0" height="0" aria-hidden className="absolute">
        <defs>
          <pattern
            id={hatchId}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect
              width="6"
              height="6"
              fill="var(--signal)"
              fillOpacity="0.08"
            />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="6"
              stroke="var(--signal)"
              strokeWidth="1.5"
              strokeOpacity="0.7"
            />
          </pattern>
        </defs>
      </svg>
      <div className={cn("mt-2", compact ? "h-[220px]" : "h-[300px]")}>
        <WeatherPlot
          spec={spec}
          rows={rows}
          forecastFrom={hatchFrom}
          compact={compact}
          hatchId={hatchId}
        />
      </div>

      <figcaption className="text-muted-foreground mt-2 font-mono text-xs">
        {spec.caption}
      </figcaption>
      <DataTable spec={spec} rows={rows} />
    </figure>
  );
});

/** Before / after / gap, above the overlaid periods (D31). */
function PeriodFigures({
  spec,
  compact,
}: {
  spec: ChartSpec;
  compact: boolean;
}) {
  const [before, after] = spec.periods!;
  const unit = spec.series[0].unit;
  const gap =
    before.mean !== null && after.mean !== null
      ? Math.round((after.mean - before.mean) * 10) / 10
      : null;
  const figures = [
    { label: `Avant · ${before.label}`, value: formatValue(before.mean, unit) },
    {
      label: `Après · ${after.label}${after.forecast ? " (prévision)" : ""}`,
      value: formatValue(after.mean, unit),
    },
    {
      label: "Écart des moyennes",
      value:
        gap === null ? "–" : `${gap > 0 ? "+" : ""}${formatValue(gap, unit)}`,
    },
  ];
  return (
    <dl
      className={cn("mt-3 grid gap-3", compact ? "grid-cols-1" : "grid-cols-3")}
    >
      {figures.map((figure) => (
        <div key={figure.label}>
          <dt className="text-muted-foreground text-xs">{figure.label}</dt>
          <dd className="font-mono text-lg tabular-nums">{figure.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Series names (identity never by colour alone) and the forecast marker. */
function Legend({
  spec,
  firstX,
  hatched,
  hatchId,
}: {
  spec: ChartSpec;
  firstX: string | undefined;
  hatched: boolean;
  hatchId: string;
}) {
  const allForecast = (i: number) => spec.series[i].forecastFrom === firstX;
  const single = spec.series.length < 2;
  if (single && !hatched && !allForecast(0)) return null;
  return (
    <ul className="text-muted-foreground mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {spec.series.length > 1 &&
        spec.series.map((series, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className={cn(
                "rounded-full",
                series.type === "bar" ? "size-2" : "h-0.5 w-3",
              )}
              style={{ background: seriesColor(i) }}
            />
            {series.name}
            {allForecast(i) && " (prévision)"}
          </li>
        ))}
      {single && !hatched && <li>Valeurs prévues</li>}
      {hatched && (
        <li className="flex items-center gap-1.5">
          <svg aria-hidden width="12" height="8">
            <rect width="12" height="8" fill={`url(#${hatchId})`} />
          </svg>
          Prévision
        </li>
      )}
    </ul>
  );
}

/** "Voir les données": the values as a table (DESIGN.md, Accessible chart). */
function DataTable({
  spec,
  rows,
}: {
  spec: ChartSpec;
  rows: ReturnType<typeof mergeSeries>;
}) {
  return (
    <details className="mt-2 text-xs">
      <summary className="text-muted-foreground hover:text-foreground w-fit cursor-pointer">
        Voir les données
      </summary>
      <div className="mt-2 max-h-64 overflow-auto">
        <table className="w-full font-mono tabular-nums">
          <thead className="bg-card sticky top-0">
            <tr className="text-muted-foreground border-b text-left">
              <th scope="col" className="py-1 pr-3 font-normal">
                {spec.xAxis.label}
              </th>
              {spec.series.map((series, i) => (
                <th
                  key={i}
                  scope="col"
                  className="py-1 pr-3 text-right font-normal"
                >
                  {series.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.x} className="border-b last:border-0">
                <th scope="row" className="py-1 pr-3 text-left font-normal">
                  {formatX(row, spec.xAxis)}
                </th>
                {spec.series.map((series, i) => {
                  const band = row.bands[seriesKey(i)];
                  return (
                    <td key={i} className="py-1 pr-3 text-right">
                      {formatValue(row.values[seriesKey(i)], series.unit)}
                      {band &&
                        ` (${formatValue(band[0], "").trim()} à ${formatValue(band[1], "").trim()})`}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
