import { z } from "zod";
import { daysBetween } from "@/lib/weather/date-range";
import { chartTypeSchema } from "./schema";
import {
  fieldFor,
  granularitySchema,
  TEMPERATURE_RANGE_FIELDS,
  type Granularity,
  VARIABLES,
  weatherVariableSchema,
} from "@/lib/weather/variables";

/** Tool name, shared by the server tool and its UI. */
export const WEATHER_TOOL = "show_weather_chart";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .describe("Absolute date, YYYY-MM-DD");

/**
 * What the model may ask for: the input of the show_weather_chart tool. One
 * schema gives the JSON schema sent to the model, the runtime check and the
 * type. The model describes the chart; it never handles the data.
 */
export const chartRequestSchema = z
  .object({
    locations: z
      .array(
        z.object({
          name: z
            .string()
            .min(1)
            .max(100)
            .describe(
              "Place name in English or Latin script, e.g. Lyon, Moscow",
            ),
          countryCode: z
            .string()
            .regex(/^[A-Za-z]{2}$/)
            .optional()
            .describe("ISO 3166-1 alpha-2 country code, e.g. FR"),
        }),
      )
      .min(1)
      .max(5),
    periods: z
      .array(z.object({ startDate: isoDate, endDate: isoDate }))
      .min(1)
      .max(2)
      .describe(
        "One period, or two of the same length to compare them (before / after)",
      ),
    granularity: granularitySchema,
    variables: z.array(weatherVariableSchema).min(1).max(2),
    aggregate: z
      .enum(["none", "mean", "min", "max", "sum"])
      .describe("Not none: one value per place over the period (ranking)"),
    chart: z.object({
      type: chartTypeSchema.describe(
        "range: daily min–max band of the temperature",
      ),
      title: z
        .string()
        .min(1)
        .max(80)
        .describe(
          "Chart title in the language of the user's last message, e.g. Temperatures in Lyon",
        ),
    }),
  })
  .superRefine((request, ctx) => {
    const issue = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    if (new Set(request.variables).size !== request.variables.length) {
      issue("variables must be different");
    }
    if (
      request.aggregate === "sum" &&
      request.variables.some((v) => !VARIABLES[v].cumulative)
    ) {
      issue("aggregate sum is for precipitation only");
    }
    if (request.periods.length === 2) {
      if (request.locations.length !== 1) {
        issue("comparing two periods works for one place only");
      }
      if (request.aggregate !== "none") {
        issue("comparing two periods needs aggregate none");
      }
    }
    if (request.chart.type === "range") {
      if (
        request.variables.length !== 1 ||
        request.variables[0] !== "temperature"
      ) {
        issue("chart type range is for the temperature only");
      }
      if (request.aggregate !== "none") issue("range needs aggregate none");
    }
  });

export type ChartRequest = z.infer<typeof chartRequestSchema>;

/**
 * Longest period drawn hour by hour: 16 days × 24 h = 384 points, under the
 * 500 points of a series, so hourly values are never averaged away (a rain
 * total or a temperature peak would be wrong). Beyond, values are daily.
 */
export const MAX_HOURLY_DAYS = 16;

/**
 * The granularity actually fetched. Claude chooses (D27); the server only
 * corrects what is impossible or misleading: daily max / min and the min–max
 * band only exist per day, and a long period is daily (MAX_HOURLY_DAYS).
 */
export function resolveGranularity(request: ChartRequest): Granularity {
  const dailyOnly =
    request.chart.type === "range" ||
    request.variables.some((v) => VARIABLES[v].hourly === null) ||
    request.periods.some(
      (p) => daysBetween(p.startDate, p.endDate) + 1 > MAX_HOURLY_DAYS,
    );
  return dailyOnly ? "daily" : request.granularity;
}

/** Open-Meteo fields to fetch for a request. */
export function fieldsFor(
  request: ChartRequest,
  granularity: Granularity,
): string[] {
  if (request.chart.type === "range") {
    return Object.values(TEMPERATURE_RANGE_FIELDS);
  }
  return request.variables.map(
    (v) => fieldFor(v, granularity) ?? VARIABLES[v].daily,
  );
}
