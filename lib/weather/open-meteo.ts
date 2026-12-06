import "server-only";
import { z } from "zod";
import { WeatherError } from "./errors";

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

export type Granularity = "hourly" | "daily";

export type WeatherData = {
  /** Local times: "YYYY-MM-DD" (daily) or "YYYY-MM-DDTHH:00" (hourly). */
  time: string[];
  /** One array per requested Open-Meteo field, aligned with `time`. */
  values: Record<string, (number | null)[]>;
  timezone: string;
};

const blockSchema = z
  .object({ time: z.array(z.string()) })
  .catchall(z.array(z.number().nullable()));

const responseSchema = z.object({
  timezone: z.string(),
  hourly: blockSchema.optional(),
  daily: blockSchema.optional(),
});

/**
 * Weather for one place and one period, from the Forecast API (D26: no
 * Archive API). `fields` are Open-Meteo names (see variables.ts).
 * Coordinates are rounded to 2 decimals (about 1 km) so that nearby requests
 * share the Next fetch cache entry (15 min). No weather table in the database
 * (JOURNAL D11).
 */
export async function getWeather(
  request: {
    latitude: number;
    longitude: number;
    fields: string[];
    granularity: Granularity;
    startDate: string;
    endDate: string;
  },
  signal?: AbortSignal,
): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: request.latitude.toFixed(2),
    longitude: request.longitude.toFixed(2),
    timezone: "auto",
    start_date: request.startDate,
    end_date: request.endDate,
    [request.granularity]: request.fields.join(","),
  });
  const url = `${FORECAST_URL}?${params}`;

  const started = performance.now();
  let json: unknown;
  try {
    const res = await fetch(url, { signal, next: { revalidate: 900 } });
    json = await res.json();
    if (!res.ok) {
      const reason = (json as { reason?: unknown })?.reason;
      throw new Error(`HTTP ${res.status}: ${String(reason)}`);
    }
  } catch (error) {
    if (signal?.aborted) throw error;
    console.error("[open-meteo]", url, error);
    throw new WeatherError(
      "UPSTREAM_ERROR",
      "le service météo (Open-Meteo) est indisponible, réessayer plus tard.",
    );
  } finally {
    // Measured, to judge later whether a cache in the database is worth it.
    console.info(
      "[open-meteo]",
      url,
      `${Math.round(performance.now() - started)} ms`,
    );
  }

  const parsed = responseSchema.safeParse(json);
  const block = parsed.success ? parsed.data[request.granularity] : undefined;
  if (!parsed.success || !block) {
    throw new WeatherError(
      "UPSTREAM_ERROR",
      "réponse inattendue du service météo.",
    );
  }
  const { time, ...rest } = block;
  const values: Record<string, (number | null)[]> = {};
  for (const field of request.fields) {
    values[field] = rest[field] ?? time.map(() => null);
  }
  return { time, values, timezone: parsed.data.timezone };
}
