import { describe, expect, it } from "vitest";
import { downsample } from "./downsample";
import { parseWeatherError, WeatherError } from "./errors";
import { summarize } from "./stats";
import { fieldFor, VARIABLES, weatherVariableSchema } from "./variables";

describe("variables", () => {
  it("maps every variable to a daily field, and to an hourly one when it exists", () => {
    for (const [name, info] of Object.entries(VARIABLES)) {
      expect(info.daily, name).toBeTruthy();
      expect(info.unit, name).toBeTruthy();
    }
    expect(fieldFor("temperature", "hourly")).toBe("temperature_2m");
    expect(fieldFor("temperature_max", "hourly")).toBeNull();
    expect(fieldFor("precipitation", "daily")).toBe("precipitation_sum");
  });

  it("refuses an unknown variable", () => {
    expect(weatherVariableSchema.safeParse("pressure").success).toBe(false);
  });
});

describe("summarize", () => {
  it("ignores missing values", () => {
    expect(summarize([2, null, 4, 0])).toEqual({
      min: 0,
      max: 4,
      mean: 2,
      sum: 6,
      count: 3,
    });
  });

  it("handles an empty or all-missing series", () => {
    expect(summarize([null, null]).count).toBe(0);
    expect(summarize([]).mean).toBeNull();
  });
});

describe("downsample", () => {
  const points = Array.from({ length: 2000 }, (_, i) => ({
    x: `p${i}`,
    y: i,
    low: i - 1,
    high: i + 1,
  }));

  it("keeps at most 500 points and both ends", () => {
    const out = downsample(points);
    expect(out.length).toBeLessThanOrEqual(500);
    expect(out[0]).toEqual(points[0]);
    expect(out.at(-1)).toEqual(points.at(-1));
  });

  it("keeps the extremes of a band", () => {
    const out = downsample(points, 10);
    const lows = out.map((p) => p.low ?? Infinity);
    const highs = out.map((p) => p.high ?? -Infinity);
    expect(Math.min(...lows)).toBe(-1);
    expect(Math.max(...highs)).toBe(2000);
  });

  it("leaves short series untouched", () => {
    expect(downsample(points.slice(0, 10))).toHaveLength(10);
  });
});

describe("WeatherError", () => {
  it("prefixes the message with its code, and the UI can split it back", () => {
    const error = new WeatherError("TOO_OLD", "trop ancien.");
    expect(error.message).toBe("TOO_OLD: trop ancien.");
    expect(parseWeatherError(error.message)).toEqual({
      code: "TOO_OLD",
      message: "trop ancien.",
    });
    expect(parseWeatherError("autre erreur").code).toBeNull();
  });
});
