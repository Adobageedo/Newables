import "server-only";
import { z } from "zod";
import { WeatherError } from "./errors";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";

export type Place = {
  name: string;
  /** Resolved place shown to the user: "Lyon, Auvergne-Rhône-Alpes, FR". */
  label: string;
  latitude: number;
  longitude: number;
  timezone: string;
};

// No "results" key at all when nothing matches (checked against the API).
const responseSchema = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        timezone: z.string(),
        country_code: z.string().optional(),
        admin1: z.string().optional(),
      }),
    )
    .optional(),
});

/** First match for a place name, optionally within a country (ISO alpha-2). */
export async function geocode(
  query: { name: string; countryCode?: string },
  signal?: AbortSignal,
): Promise<Place> {
  const params = new URLSearchParams({
    name: query.name,
    count: "1",
    language: "fr",
    format: "json",
  });
  if (query.countryCode) {
    params.set("countryCode", query.countryCode.toUpperCase());
  }

  let json: unknown;
  try {
    // A place does not move: cache for a week.
    const res = await fetch(`${GEOCODING_URL}?${params}`, {
      signal,
      next: { revalidate: 604_800 },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    json = await res.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    console.error("[geocode]", error);
    throw new WeatherError(
      "UPSTREAM_ERROR",
      "le service de géocodage est indisponible, réessayer plus tard.",
    );
  }

  const parsed = responseSchema.safeParse(json);
  const match = parsed.success ? parsed.data.results?.[0] : undefined;
  if (!match) {
    throw new WeatherError(
      "LOCATION_NOT_FOUND",
      `aucun lieu ne correspond à « ${query.name} »${query.countryCode ? ` (${query.countryCode})` : ""}. Demander une ville plus connue ou le pays.`,
    );
  }
  return {
    name: match.name,
    label: [match.name, match.admin1, match.country_code]
      .filter(Boolean)
      .join(", "),
    latitude: match.latitude,
    longitude: match.longitude,
    timezone: match.timezone,
  };
}
