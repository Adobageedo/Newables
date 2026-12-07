import { WeatherError } from "./errors";

/**
 * Supported window (JOURNAL D41): from the first day of the Historical Weather
 * API (ERA5, 1940) to the last forecast day. Open-Meteo forecasts 16 days
 * counting today, so the last day is today + 15 (checked against the API,
 * which refuses later end dates). A period lasts at most a year, to keep the
 * response and the chart small.
 */
const ARCHIVE_START = "1940-01-01";
const FORECAST_DAYS = 16;
export const MAX_PERIOD_DAYS = 366;

export type Period = { startDate: string; endDate: string };

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date (YYYY-MM-DD) in a time zone. */
export function localDate(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}

/** Current local time rounded down to the hour ("YYYY-MM-DDTHH:00"). */
export function localHour(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:00`;
}

/**
 * Midnight UTC of the day of "YYYY-MM-DD" or "YYYY-MM-DDTHH:00": local dates
 * are handled as UTC days, so no time zone ever shifts them.
 */
export function parseDay(date: string): Date {
  return new Date(`${date.slice(0, 10)}T00:00:00Z`);
}

/** Adds days to a YYYY-MM-DD date, without time zones involved. */
export function addDays(date: string, days: number): string {
  const d = parseDay(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Number of days from the day of a to the day of b (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round(
    (parseDay(b).getTime() - parseDay(a).getTime()) / 86_400_000,
  );
}

function isValidDate(date: string): boolean {
  return (
    ISO_DATE.test(date) && parseDay(date).toISOString().slice(0, 10) === date
  );
}

/** Earliest and latest supported dates for a given local today. */
export function supportedWindow(today: string) {
  return {
    earliest: ARCHIVE_START,
    latest: addDays(today, FORECAST_DAYS - 1),
  };
}

/**
 * Recent past days come from the Forecast API, like the forecasts (D47): the
 * questions asked most often ("this week", "yesterday") then need one API
 * only, and do not fail when the archive is slow. The Forecast API has real
 * values for about 70 days back; 30 leaves a margin.
 */
const RECENT_DAYS = 30;

/**
 * Splits a period between the two APIs: days before today - RECENT_DAYS come
 * from the Historical Weather API, later days from the Forecast API.
 */
export function splitBySource(
  period: Period,
  today: string,
): { archive: Period | null; forecast: Period | null } {
  const { startDate, endDate } = period;
  const boundary = addDays(today, -RECENT_DAYS);
  const beforeBoundary = addDays(boundary, -1);
  return {
    archive:
      startDate < boundary
        ? {
            startDate,
            endDate: endDate < boundary ? endDate : beforeBoundary,
          }
        : null,
    forecast:
      endDate >= boundary
        ? { startDate: startDate > boundary ? startDate : boundary, endDate }
        : null,
  };
}

/**
 * Checks one or two periods against the supported window. The model converts
 * relative dates itself; this is the server-side safety net. Throws a
 * WeatherError whose message tells the model what is possible instead.
 */
export function checkPeriods(periods: Period[], today: string): void {
  const { earliest, latest } = supportedWindow(today);
  for (const { startDate, endDate } of periods) {
    if (!isValidDate(startDate) || !isValidDate(endDate)) {
      throw new WeatherError(
        "INVALID_RANGE",
        `dates invalides (${startDate} → ${endDate}), format attendu AAAA-MM-JJ.`,
      );
    }
    if (startDate > endDate) {
      throw new WeatherError(
        "INVALID_RANGE",
        `la date de début (${startDate}) est après la date de fin (${endDate}).`,
      );
    }
    if (startDate < earliest) {
      throw new WeatherError(
        "TOO_OLD",
        `impossible d'obtenir la météo aussi ancienne. Les données commencent le ${earliest}.`,
      );
    }
    if (endDate > latest) {
      throw new WeatherError(
        "OUT_OF_RANGE",
        `les prévisions s'arrêtent au ${latest} (${FORECAST_DAYS} jours, aujourd'hui compris : ${today}).`,
      );
    }
    if (daysBetween(startDate, endDate) + 1 > MAX_PERIOD_DAYS) {
      throw new WeatherError(
        "INVALID_RANGE",
        `période trop longue (${daysBetween(startDate, endDate) + 1} jours) : ${MAX_PERIOD_DAYS} jours au maximum par graphique.`,
      );
    }
  }
  if (periods.length === 2) {
    const [a, b] = periods.map((p) => daysBetween(p.startDate, p.endDate));
    if (a !== b) {
      throw new WeatherError(
        "INVALID_RANGE",
        `pour comparer deux périodes, elles doivent avoir la même durée (${a + 1} jours contre ${b + 1}).`,
      );
    }
  }
}
