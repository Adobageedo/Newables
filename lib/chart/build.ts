import { downsample } from "@/lib/weather/downsample";
import { WeatherError } from "@/lib/weather/errors";
import type { Place } from "@/lib/weather/geocode";
import type { WeatherData } from "@/lib/weather/open-meteo";
import { summarize } from "@/lib/weather/stats";
import {
  TEMPERATURE_RANGE_FIELDS,
  VARIABLES,
  type WeatherVariable,
} from "@/lib/weather/variables";
import { fieldsFor, type ChartRequest } from "./request";
import {
  MAX_POINTS,
  type ChartPoint,
  type ChartSeries,
  type ChartSpec,
} from "./schema";

const SOURCE =
  "Open-Meteo (Historical Weather API for days older than a month, Forecast API for recent days and forecasts)";

/** Everything the server fetched for one request. */
export type ChartInput = {
  request: ChartRequest;
  granularity: "hourly" | "daily";
  places: Place[];
  /** data[place][period], same order as the request. */
  data: WeatherData[][];
  /** Local "now" of each place: today's date and the current hour. */
  now: { date: string; hour: string }[];
};

/** What goes back to the model: small, never the raw series (< 2 KB). */
export type ChartSummary = {
  places: string[];
  periods: { start: string; end: string }[];
  granularity: "hourly" | "daily";
  source: string;
  notes: string[];
  series: {
    name: string;
    unit: string;
    min: number | null;
    minAt: string | null;
    max: number | null;
    maxAt: string | null;
    mean: number | null;
    sum?: number | null;
    /** Ranking: the value of each place, so the model can name them all. */
    values?: { x: string; y: number | null }[];
  }[];
  comparison?: {
    before: number | null;
    after: number | null;
    difference: number | null;
  };
};

const DAY = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "6 déc. 2026" from "2026-12-06". */
export function formatDay(date: string): string {
  return DAY.format(new Date(`${date.slice(0, 10)}T00:00:00Z`));
}

function formatPeriod(start: string, end: string): string {
  return start === end
    ? formatDay(start)
    : `${formatDay(start)} → ${formatDay(end)}`;
}

/** Field values of one variable (or of the band) at index i. */
function pointAt(
  request: ChartRequest,
  data: WeatherData,
  field: string,
  i: number,
): Omit<ChartPoint, "x"> {
  if (request.chart.type === "range") {
    return {
      y: data.values[TEMPERATURE_RANGE_FIELDS.mean][i],
      low: data.values[TEMPERATURE_RANGE_FIELDS.low][i],
      high: data.values[TEMPERATURE_RANGE_FIELDS.high][i],
    };
  }
  return { y: data.values[field][i] };
}

/** First time that is forecast for a place: today (daily) or this hour. */
function forecastStart(input: ChartInput, placeIndex: number): string {
  const now = input.now[placeIndex];
  return input.granularity === "daily" ? now.date : now.hour;
}

/** "J3" (daily) or "J3 06 h" (hourly): position inside a compared period. */
function relativeX(
  time: string,
  start: string,
  index: number,
  hourly: boolean,
): string {
  if (!hourly) return `J${index + 1}`;
  const day = Math.round(
    (Date.parse(`${time.slice(0, 10)}T00:00:00Z`) -
      Date.parse(`${start}T00:00:00Z`)) /
      86_400_000,
  );
  return `J${day + 1} ${time.slice(11, 13)} h`;
}

const AGGREGATE_LABELS = {
  mean: "moyenne",
  min: "minimum",
  max: "maximum",
  sum: "cumul",
} as const;

function axisTitle(
  variable: WeatherVariable,
  granularity: "hourly" | "daily",
  aggregate: ChartRequest["aggregate"],
): string {
  const info = VARIABLES[variable];
  // Rain is per hour or per day, except a sum over the whole period.
  const unit =
    info.unit === "mm" && aggregate !== "sum"
      ? `mm / ${granularity === "daily" ? "jour" : "h"}`
      : info.unit;
  return aggregate === "none"
    ? `${info.axisLabel} (${unit})`
    : `${info.axisLabel} (${unit}, ${AGGREGATE_LABELS[aggregate]})`;
}

/**
 * Turns the fetched weather into the ChartSpec streamed to the browser, and
 * the small summary returned to the model. Pure: no fetch, no clock.
 */
export function buildChartSpec(input: ChartInput): {
  spec: ChartSpec;
  summary: ChartSummary;
} {
  const { request, granularity, places } = input;
  const fields = fieldsFor(request, granularity);
  const notes: string[] = [];
  // Units of the variables that add up (rain): summed, never averaged.
  const cumulativeUnits = new Set(
    request.variables
      .filter((v) => VARIABLES[v].cumulative)
      .map((v) => VARIABLES[v].unit),
  );

  // One Y axis per unit: the first variable's unit on the left.
  const units = [...new Set(request.variables.map((v) => VARIABLES[v].unit))];
  const yAxes = units.map((unit, i) => {
    const variable = request.variables.find((v) => VARIABLES[v].unit === unit)!;
    return {
      id: i === 0 ? ("left" as const) : ("right" as const),
      label: axisTitle(variable, granularity, request.aggregate),
      unit,
    };
  });
  const axisOf = (v: WeatherVariable) =>
    units.indexOf(VARIABLES[v].unit) === 0
      ? ("left" as const)
      : ("right" as const);
  // Two units: each variable keeps its usual form (line for temperature, bars for rain).
  const typeOf = (v: WeatherVariable): ChartSeries["type"] =>
    units.length > 1 ? VARIABLES[v].chart : request.chart.type;

  let series: ChartSeries[] = [];
  let xAxis: ChartSpec["xAxis"];
  let periods: ChartSpec["periods"];

  if (request.aggregate !== "none") {
    // One bar per place: "which city was the warmest last month".
    const aggregate = request.aggregate;
    xAxis = { kind: "category", label: "Lieu" };
    series = request.variables.map((v, vi) => {
      const points = places.map((place, pi) => {
        const stats = summarize(input.data[pi][0].values[fields[vi]]);
        return { x: place.name, y: stats[aggregate] };
      });
      if (request.variables.length === 1)
        points.sort((a, b) => (b.y ?? -Infinity) - (a.y ?? -Infinity));
      return {
        name: VARIABLES[v].label,
        type: "bar",
        yAxisId: axisOf(v),
        unit: VARIABLES[v].unit,
        points,
      };
    });
    notes.push(`${AGGREGATE_LABELS[aggregate]} sur la période`);
  } else if (request.periods.length === 2) {
    // Before / after: both periods on the same "J1…Jn" axis (D31).
    const hourly = granularity === "hourly";
    xAxis = {
      kind: "period-day",
      granularity,
      label: hourly ? "Heure de la période" : "Jour de la période",
    };
    const forecastFrom = forecastStart(input, 0);
    series = request.periods.flatMap((period, k) =>
      request.variables.map((v, vi) => {
        const data = input.data[0][k];
        const points = data.time.map((time, i) => ({
          x: relativeX(time, period.startDate, i, hourly),
          t: time,
          ...pointAt(request, data, fields[vi], i),
        }));
        const first = points.find((p) => p.t >= forecastFrom);
        const label = formatPeriod(period.startDate, period.endDate);
        return {
          name:
            request.variables.length > 1
              ? `${label} · ${VARIABLES[v].label}`
              : label,
          type: typeOf(v),
          yAxisId: axisOf(v),
          unit: VARIABLES[v].unit,
          forecastFrom: first?.x,
          points,
        };
      }),
    );
    const perPeriod = request.variables.length;
    const means = [0, 1].map(
      (k) => summarize(series[k * perPeriod].points.map((p) => p.y)).mean,
    );
    periods = request.periods.map((p, k) => ({
      label: formatPeriod(p.startDate, p.endDate),
      start: p.startDate,
      end: p.endDate,
      mean: means[k],
      forecast: p.endDate >= input.now[0].date,
    })) as ChartSpec["periods"];
  } else {
    // One period: one series per place and variable, on a time axis.
    const zones = new Set(places.map((p) => p.timezone));
    xAxis = {
      kind: "time",
      granularity,
      label:
        granularity === "daily"
          ? "Jour"
          : zones.size === 1
            ? `Heure locale (${places[0].timezone})`
            : "Heure locale de chaque lieu",
    };
    series = places.flatMap((place, pi) =>
      request.variables.map((v, vi) => {
        const data = input.data[pi][0];
        const points = data.time.map((time, i) => ({
          x: time,
          ...pointAt(request, data, fields[vi], i),
        }));
        const start = forecastStart(input, pi);
        const name =
          places.length > 1 && request.variables.length > 1
            ? `${place.name} · ${VARIABLES[v].label}`
            : places.length > 1 || request.variables.length === 1
              ? place.name
              : VARIABLES[v].label;
        return {
          name,
          type: typeOf(v),
          yAxisId: axisOf(v),
          unit: VARIABLES[v].unit,
          forecastFrom: points.find((p) => p.x >= start)?.x,
          points,
        };
      }),
    );
  }

  // Open-Meteo returns null where it has no data: drop empty series, say
  // where data starts.
  series = series.filter((s) => s.points.some((p) => p.y !== null));
  if (series.length === 0) {
    throw new WeatherError(
      "NO_DATA",
      "Open-Meteo n'a pas de données pour cette période et ce lieu. Proposer une autre période.",
    );
  }
  if (xAxis.kind === "time") {
    const firstKnown = series
      .map((s) => s.points.find((p) => p.y !== null)!.x)
      .sort()[0];
    if (firstKnown > series[0].points[0].x) {
      notes.push(`pas de données avant le ${formatDay(firstKnown)}`);
    }
  }
  // Figures for the model come from every point, before any downsampling.
  const summary: ChartSummary = {
    places: places.map((p) => p.label),
    periods: request.periods.map((p) => ({
      start: p.startDate,
      end: p.endDate,
    })),
    granularity,
    source: SOURCE,
    notes,
    series: series.map((s) => {
      const known = s.points.filter((p) => p.y !== null);
      const lows = known.map((p) => ({ at: p.t ?? p.x, v: p.low ?? p.y! }));
      const highs = known.map((p) => ({ at: p.t ?? p.x, v: p.high ?? p.y! }));
      const minPoint = lows.reduce((a, b) => (b.v < a.v ? b : a), lows[0]);
      const maxPoint = highs.reduce((a, b) => (b.v > a.v ? b : a), highs[0]);
      const stats = summarize(known.map((p) => p.y));
      return {
        name: s.name,
        unit: s.unit,
        min: minPoint?.v ?? null,
        minAt: minPoint?.at ?? null,
        max: maxPoint?.v ?? null,
        maxAt: maxPoint?.at ?? null,
        mean: stats.mean,
        ...(cumulativeUnits.has(s.unit) ? { sum: stats.sum } : {}),
        ...(xAxis.kind === "category"
          ? { values: s.points.map((p) => ({ x: p.x, y: p.y })) }
          : {}),
      };
    }),
  };
  if (periods) {
    const [before, after] = periods.map((p) => p.mean);
    summary.comparison = {
      before,
      after,
      difference:
        before !== null && after !== null
          ? Math.round((after - before) * 10) / 10
          : null,
    };
  }

  const spec: ChartSpec = {
    title: request.chart.title,
    xAxis,
    yAxes,
    series: series.map((s) => ({
      ...s,
      points: downsample(s.points, MAX_POINTS, cumulativeUnits.has(s.unit)),
    })),
    periods,
    // Place and period are already in the title and on the axes: the
    // caption only names the source. Notes go to the model (summary).
    caption: "Données Open-Meteo",
  };
  return { spec, summary };
}
