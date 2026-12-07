import { z } from "zod";
import type { ChartType } from "@/lib/chart/schema";

/**
 * The only weather variables the model may ask for, and the one table that
 * maps them to Open-Meteo. `hourly: null` means the value only exists per day
 * (a daily maximum has no hourly equivalent).
 */
const WEATHER_VARIABLES = [
  "temperature",
  "temperature_max",
  "temperature_min",
  "precipitation",
  "wind_speed",
  "humidity",
  "cloud_cover",
] as const;

export const weatherVariableSchema = z.enum(WEATHER_VARIABLES);
export type WeatherVariable = z.infer<typeof weatherVariableSchema>;

/** Hour by hour, or one value per day. */
export const granularitySchema = z.enum(["hourly", "daily"]);
export type Granularity = z.infer<typeof granularitySchema>;

type VariableInfo = {
  /** Series name in French ("Température max"). */
  label: string;
  /** Axis title in French, without unit ("Température"). */
  axisLabel: string;
  unit: string;
  hourly: string | null;
  daily: string;
  /** Chart type when the model asks for a mixed chart (two units). */
  chart: Exclude<ChartType, "range">;
  /** A sum makes sense (rain), a mean does for the others. */
  cumulative: boolean;
};

export const VARIABLES: Record<WeatherVariable, VariableInfo> = {
  temperature: {
    label: "Température",
    axisLabel: "Température",
    unit: "°C",
    hourly: "temperature_2m",
    daily: "temperature_2m_mean",
    chart: "line",
    cumulative: false,
  },
  temperature_max: {
    label: "Température max",
    axisLabel: "Température",
    unit: "°C",
    hourly: null,
    daily: "temperature_2m_max",
    chart: "line",
    cumulative: false,
  },
  temperature_min: {
    label: "Température min",
    axisLabel: "Température",
    unit: "°C",
    hourly: null,
    daily: "temperature_2m_min",
    chart: "line",
    cumulative: false,
  },
  precipitation: {
    label: "Pluie",
    axisLabel: "Pluie",
    unit: "mm",
    hourly: "precipitation",
    daily: "precipitation_sum",
    chart: "bar",
    cumulative: true,
  },
  wind_speed: {
    label: "Vent",
    axisLabel: "Vent",
    unit: "km/h",
    hourly: "wind_speed_10m",
    daily: "wind_speed_10m_max",
    chart: "line",
    cumulative: false,
  },
  humidity: {
    label: "Humidité",
    axisLabel: "Humidité",
    unit: "%",
    hourly: "relative_humidity_2m",
    daily: "relative_humidity_2m_mean",
    chart: "line",
    cumulative: false,
  },
  cloud_cover: {
    label: "Couverture nuageuse",
    axisLabel: "Nébulosité",
    unit: "%",
    hourly: "cloud_cover",
    daily: "cloud_cover_mean",
    chart: "area",
    cumulative: false,
  },
};

/** Daily min and max of the temperature, for the min–max band (D32). */
export const TEMPERATURE_RANGE_FIELDS = {
  low: "temperature_2m_min",
  mean: "temperature_2m_mean",
  high: "temperature_2m_max",
} as const;

/** Open-Meteo field of a variable at a granularity (null: daily only). */
export function fieldFor(
  variable: WeatherVariable,
  granularity: Granularity,
): string | null {
  const info = VARIABLES[variable];
  return granularity === "hourly" ? info.hourly : info.daily;
}
