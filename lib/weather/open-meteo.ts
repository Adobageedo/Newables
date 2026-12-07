import "server-only";
import { z } from "zod";
import { splitBySource, type Period } from "./date-range";
import { WeatherError } from "./errors";
import type { Granularity } from "./variables";

/**
 * Days older than a month come from the Historical Weather API, recent days
 * and forecasts from the Forecast API (D41, D47). The old past no longer
 * changes, so it is cached a day; the rest 15 minutes. The two APIs take the
 * same parameters.
 */
const SOURCES = {
  archive: {
    url: "https://archive-api.open-meteo.com/v1/archive",
    revalidate: 86_400,
  },
  forecast: { url: "https://api.open-meteo.com/v1/forecast", revalidate: 900 },
} as const;

/** Per attempt; a request that fails or times out is tried once more (D47). */
const TIMEOUT_MS = 8_000;

type Source = keyof typeof SOURCES;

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

type WeatherRequest = {
  latitude: number;
  longitude: number;
  fields: string[];
  granularity: Granularity;
  startDate: string;
  endDate: string;
  /** Local date of the place, to split the period between the two APIs. */
  today: string;
};

/**
 * Weather for one place and one period. `fields` are Open-Meteo names (see
 * variables.ts). A period that spans the boundary is fetched from both APIs, in
 * parallel, and joined. Coordinates are rounded to 2 decimals (about 1 km) so
 * that nearby requests share the Next fetch cache entry. No weather table in
 * the database (JOURNAL D11).
 */
export async function getWeather(
  request: WeatherRequest,
  signal?: AbortSignal,
): Promise<WeatherData> {
  const { archive, forecast } = splitBySource(request, request.today);
  const parts = await Promise.all([
    archive ? fetchSource("archive", request, archive, signal) : null,
    forecast ? fetchSource("forecast", request, forecast, signal) : null,
  ]);
  const blocks = parts.filter((part) => part !== null);
  const values: Record<string, (number | null)[]> = {};
  for (const field of request.fields) {
    values[field] = blocks.flatMap((block) => block.values[field]);
  }
  return {
    time: blocks.flatMap((block) => block.time),
    values,
    timezone: blocks[0].timezone,
  };
}

async function fetchSource(
  source: Source,
  request: WeatherRequest,
  period: Period,
  signal?: AbortSignal,
): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: request.latitude.toFixed(2),
    longitude: request.longitude.toFixed(2),
    timezone: "auto",
    start_date: period.startDate,
    end_date: period.endDate,
    [request.granularity]: request.fields.join(","),
  });
  const { url: base, revalidate } = SOURCES[source];
  const url = `${base}?${params}`;
  const started = performance.now();
  let json: unknown;
  try {
    const res = await fetchWithRetry(url, revalidate, signal);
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

/**
 * fetch with a timeout, tried twice: a network error or a timeout gets one
 * more attempt, an HTTP error does not (the API answered). The user's abort
 * stops everything.
 */
async function fetchWithRetry(
  url: string,
  revalidate: number,
  signal?: AbortSignal,
): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    try {
      return await fetch(url, {
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        next: { revalidate },
      });
    } catch (error) {
      if (signal?.aborted || attempt === 2) throw error;
    }
  }
}
