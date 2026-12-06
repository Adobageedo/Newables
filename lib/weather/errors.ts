/**
 * Errors the weather tool can hit. The message is written for the model, which
 * explains it to the user, and starts with the code ("TOO_OLD: ...") so the UI
 * can pick a title. Nothing here is a server failure: the route never returns a
 * 500 because of weather data.
 */
export const WEATHER_ERROR_CODES = [
  "LOCATION_NOT_FOUND",
  "TOO_OLD",
  "OUT_OF_RANGE",
  "INVALID_RANGE",
  "NO_DATA",
  "UPSTREAM_ERROR",
] as const;

export type WeatherErrorCode = (typeof WEATHER_ERROR_CODES)[number];

export class WeatherError extends Error {
  readonly code: WeatherErrorCode;

  constructor(code: WeatherErrorCode, message: string) {
    super(`${code}: ${message}`);
    this.name = "WeatherError";
    this.code = code;
  }
}

/** Splits "CODE: message" back into its parts (tool error text in the UI). */
export function parseWeatherError(text: string): {
  code: WeatherErrorCode | null;
  message: string;
} {
  const match = /^([A-Z_]+): ([\s\S]*)$/.exec(text);
  const code = WEATHER_ERROR_CODES.find((c) => c === match?.[1]) ?? null;
  return code && match
    ? { code, message: match[2] }
    : { code: null, message: text };
}
