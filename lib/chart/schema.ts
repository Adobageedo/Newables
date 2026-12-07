import { z } from "zod";
import { granularitySchema } from "@/lib/weather/variables";

/**
 * Contract between the server and the chart renderer, shared by both. The
 * server builds it from Open-Meteo data (lib/chart/build.ts); the model never
 * writes it. The renderer is a pure function of it.
 */
const MAX_SERIES = 10;
export const MAX_POINTS = 500;

/** range: daily min–max band of the temperature. */
export const chartTypeSchema = z.enum(["line", "bar", "area", "range"]);
export type ChartType = z.infer<typeof chartTypeSchema>;

const pointSchema = z.object({
  /** Axis position: local time, place name, or "J3" when comparing periods. */
  x: z.string(),
  y: z.number().nullable(),
  /** Daily min and max of a band (type "range"). */
  low: z.number().nullable().optional(),
  high: z.number().nullable().optional(),
  /** Real local time when x is relative (period comparison). */
  t: z.string().optional(),
});

const seriesSchema = z.object({
  name: z.string(),
  type: chartTypeSchema,
  yAxisId: z.enum(["left", "right"]),
  unit: z.string(),
  /** First x of the forecast part of this series (D28); absent if all past. */
  forecastFrom: z.string().optional(),
  points: z.array(pointSchema).max(MAX_POINTS),
});

export const chartSpecSchema = z.object({
  title: z.string().max(80),
  xAxis: z.object({
    kind: z.enum(["time", "category", "period-day"]),
    granularity: granularitySchema.optional(),
    label: z.string(),
  }),
  yAxes: z
    .array(
      z.object({
        id: z.enum(["left", "right"]),
        label: z.string(),
        unit: z.string(),
      }),
    )
    .min(1)
    .max(2),
  series: z.array(seriesSchema).min(1).max(MAX_SERIES),
  /** Two periods compared (D31): the before / after / gap figures. */
  periods: z
    .array(
      z.object({
        label: z.string(),
        start: z.string(),
        end: z.string(),
        mean: z.number().nullable(),
        forecast: z.boolean(),
      }),
    )
    .length(2)
    .optional(),
  /** Provenance line: resolved places, period, source, notes. */
  caption: z.string(),
});

export type ChartSpec = z.infer<typeof chartSpecSchema>;
export type ChartSeries = ChartSpec["series"][number];
export type ChartPoint = ChartSeries["points"][number];
