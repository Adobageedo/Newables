import { describe, expect, it } from "vitest";
import {
  addDays,
  checkPeriods,
  daysBetween,
  localDate,
  localHour,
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
  it("accepts today, J+15 (16 days of forecast) and J-92", () => {
    expect(codeOf(() => checkPeriods(one(today, today), today))).toBeNull();
    expect(
      codeOf(() => checkPeriods(one(today, "2026-12-21"), today)),
    ).toBeNull();
    expect(
      codeOf(() => checkPeriods(one("2026-09-05", "2026-09-10"), today)),
    ).toBeNull();
  });

  it("refuses J+16 and later with OUT_OF_RANGE", () => {
    expect(codeOf(() => checkPeriods(one(today, "2026-12-22"), today))).toBe(
      "OUT_OF_RANGE",
    );
  });

  it("refuses J-93 and older with TOO_OLD (no archive, D26)", () => {
    expect(
      codeOf(() => checkPeriods(one("2026-09-04", "2026-09-10"), today)),
    ).toBe("TOO_OLD");
    expect(() => checkPeriods(one("2025-03-01", "2025-03-31"), today)).toThrow(
      /impossible d'obtenir la météo aussi ancienne/,
    );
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
