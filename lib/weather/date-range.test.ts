import { describe, expect, it } from "vitest";
import {
  addDays,
  checkPeriods,
  daysBetween,
  localDate,
  localHour,
  splitBySource,
} from "./date-range";
import { WeatherError } from "./errors";

const today = "2026-12-06";
const one = (startDate: string, endDate: string) => [{ startDate, endDate }];

function codeOf(fn: () => void) {
  try {
    fn();
  } catch (error) {
    return error instanceof WeatherError ? error.code : "other";
  }
  return null;
}

describe("checkPeriods", () => {
  it("accepts today, J+15 (16 days of forecast) and the archive from 1940", () => {
    expect(codeOf(() => checkPeriods(one(today, today), today))).toBeNull();
    expect(
      codeOf(() => checkPeriods(one(today, "2026-12-21"), today)),
    ).toBeNull();
    expect(
      codeOf(() => checkPeriods(one("2026-09-05", "2026-09-10"), today)),
    ).toBeNull();
    expect(
      codeOf(() => checkPeriods(one("1940-01-01", "1940-01-31"), today)),
    ).toBeNull();
  });

  it("refuses J+16 and later with OUT_OF_RANGE", () => {
    expect(codeOf(() => checkPeriods(one(today, "2026-12-22"), today))).toBe(
      "OUT_OF_RANGE",
    );
  });

  it("refuses dates before 1940 with TOO_OLD", () => {
    expect(
      codeOf(() => checkPeriods(one("1939-12-31", "1940-01-05"), today)),
    ).toBe("TOO_OLD");
    expect(() => checkPeriods(one("1900-03-01", "1900-03-31"), today)).toThrow(
      /impossible d'obtenir la météo aussi ancienne/,
    );
  });

  it("refuses a period longer than 366 days", () => {
    expect(
      codeOf(() => checkPeriods(one("2024-01-01", "2024-12-31"), today)),
    ).toBeNull();
    expect(
      codeOf(() => checkPeriods(one("2024-01-01", "2025-01-01"), today)),
    ).toBe("INVALID_RANGE");
  });

  it("refuses start after end and invalid dates", () => {
    expect(
      codeOf(() => checkPeriods(one("2026-12-05", "2026-12-01"), today)),
    ).toBe("INVALID_RANGE");
    expect(
      codeOf(() => checkPeriods(one("2026-02-30", "2026-03-01"), today)),
    ).toBe("INVALID_RANGE");
  });

  it("needs two periods of the same length to compare", () => {
    const same = [
      { startDate: "2026-11-30", endDate: "2026-12-06" },
      { startDate: "2026-12-07", endDate: "2026-12-13" },
    ];
    expect(codeOf(() => checkPeriods(same, today))).toBeNull();
    const different = [
      same[0],
      { startDate: "2026-12-07", endDate: "2026-12-10" },
    ];
    expect(codeOf(() => checkPeriods(different, today))).toBe("INVALID_RANGE");
  });
});

describe("splitBySource", () => {
  const split = (startDate: string, endDate: string) =>
    splitBySource({ startDate, endDate }, today);

  it("sends the last 30 days and the forecast to the Forecast API, older days to the archive", () => {
    // Today 6 Dec: the boundary is 6 Nov.
    expect(split("2026-12-01", "2026-12-10")).toEqual({
      archive: null,
      forecast: { startDate: "2026-12-01", endDate: "2026-12-10" },
    });
    expect(split("2026-11-01", "2026-11-30")).toEqual({
      archive: { startDate: "2026-11-01", endDate: "2026-11-05" },
      forecast: { startDate: "2026-11-06", endDate: "2026-11-30" },
    });
    expect(split("2003-08-01", "2003-08-31")).toEqual({
      archive: { startDate: "2003-08-01", endDate: "2003-08-31" },
      forecast: null,
    });
  });
});

describe("date helpers", () => {
  it("adds days and counts them across months", () => {
    expect(addDays("2026-12-06", -92)).toBe("2026-09-05");
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(daysBetween("2026-11-30", "2026-12-06")).toBe(6);
  });

  it("gives the local date and hour of a time zone", () => {
    const now = new Date("2026-12-06T23:30:00Z");
    expect(localDate(now, "Europe/Paris")).toBe("2026-12-07");
    expect(localDate(now, "America/New_York")).toBe("2026-12-06");
    expect(localHour(now, "Europe/Paris")).toBe("2026-12-07T00:00");
  });
});
