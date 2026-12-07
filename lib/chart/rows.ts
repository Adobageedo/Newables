import type { ChartSpec } from "./schema";

/**
 * One row per x position, the shape Recharts plots. Values are keyed by
 * series ("s0", "s1"…) because two series can share a name.
 */
export type ChartRow = {
  x: string;
  /** Real local time when x is relative (period comparison). */
  t?: string;
  values: Record<string, number | null>;
  /** Min–max band of "range" series. */
  bands: Record<string, [number, number] | null>;
  /** Comparison: the gap between the two periods, shaded. */
  gap?: [number, number] | null;
};

export const seriesKey = (index: number) => `s${index}`;

/** Merges the series of a spec into rows, in x order. Pure. */
export function mergeSeries(spec: ChartSpec): ChartRow[] {
  const rows = new Map<string, ChartRow>();
  spec.series.forEach((series, i) => {
    const key = seriesKey(i);
    for (const point of series.points) {
      let row = rows.get(point.x);
      if (!row) {
        row = { x: point.x, values: {}, bands: {} };
        rows.set(point.x, row);
      }
      if (point.t && !row.t) row.t = point.t;
      row.values[key] = point.y;
      if (series.type === "range") {
        row.bands[key] =
          point.low != null && point.high != null
            ? [point.low, point.high]
            : null;
      }
    }
  });
  const result = [...rows.values()];
  // ISO local times sort as strings; categories and "J1…" keep their order.
  if (spec.xAxis.kind === "time") result.sort((a, b) => a.x.localeCompare(b.x));
  if (spec.periods && spec.series.length === 2) {
    for (const row of result) {
      const a = row.values.s0;
      const b = row.values.s1;
      row.gap =
        a != null && b != null ? [Math.min(a, b), Math.max(a, b)] : null;
    }
  }
  return result;
}

/** First x of the forecast part: the earliest one among the series. */
export function forecastStart(
  spec: ChartSpec,
  rows: ChartRow[],
): string | null {
  const starts = new Set(
    spec.series.map((s) => s.forecastFrom).filter((x) => x !== undefined),
  );
  return rows.find((row) => starts.has(row.x))?.x ?? null;
}

/** Hourly axis: a tick every 6 h (midnight shows the day). */
export function hourlyTicks(rows: ChartRow[]): string[] {
  return rows
    .map((row) => row.x)
    .filter((x) => Number(x.slice(11, 13)) % 6 === 0);
}
