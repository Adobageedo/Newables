import { parseDay } from "@/lib/weather/date-range";
import type { ChartRow } from "./rows";
import type { ChartSpec } from "./schema";

/*
 * Every French label of the charts: dates, ticks, values and the text
 * alternative. Local dates are formatted as UTC days (parseDay), so the
 * browser's time zone never shifts them.
 */

const DAY = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "6 déc. 2026" from "2026-12-06". */
export function formatDay(date: string): string {
  return DAY.format(parseDay(date));
}

export function formatPeriod(start: string, end: string): string {
  return start === end
    ? formatDay(start)
    : `${formatDay(start)} → ${formatDay(end)}`;
}

const WEEKDAY = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  timeZone: "UTC",
});
const FULL_DAY = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const NUMBER = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

/** Short tick: "lun. 7" for a day, "06 h" inside a day, x as is otherwise. */
export function formatTick(x: string, xAxis: ChartSpec["xAxis"]): string {
  if (xAxis.kind !== "time") return x;
  if (xAxis.granularity === "hourly" && x.slice(11, 13) !== "00") {
    return `${x.slice(11, 13)} h`;
  }
  return WEEKDAY.format(parseDay(x));
}

/** Full label for the tooltip and the table: "lundi 7 décembre, 06 h". */
export function formatX(
  row: Pick<ChartRow, "x" | "t">,
  xAxis: ChartSpec["xAxis"],
): string {
  const time = xAxis.kind === "time" ? row.x : row.t;
  if (!time) return row.x;
  const day = FULL_DAY.format(parseDay(time));
  const hour = time.length > 10 ? `, ${time.slice(11, 13)} h` : "";
  return xAxis.kind === "period-day"
    ? `${row.x} · ${day}${hour}`
    : `${day}${hour}`;
}

export function formatValue(
  value: number | null | undefined,
  unit: string,
): string {
  return value == null ? "–" : `${NUMBER.format(value)} ${unit}`;
}

/** Text alternative of the chart (aria-label): title, extremes, source. */
export function describeChart(spec: ChartSpec): string {
  const series = spec.series.map((s) => {
    const values = s.points
      .flatMap((p) => [p.low, p.y, p.high])
      .filter((v): v is number => v != null);
    if (values.length === 0) return `${s.name} : pas de données`;
    return `${s.name} : de ${formatValue(Math.min(...values), s.unit)} à ${formatValue(Math.max(...values), s.unit)}`;
  });
  return [spec.title, ...series, spec.caption].join(". ");
}
