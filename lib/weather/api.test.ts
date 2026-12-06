import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WeatherError } from "./errors";
import { geocode } from "./geocode";
import { getWeather } from "./open-meteo";

// Real Open-Meteo responses, recorded on 2026-12-06.
const fixture = (name: string) =>
  JSON.parse(readFileSync(join(__dirname, "__fixtures__", name), "utf8"));

function mockFetch(body: unknown, status = 200) {
  const fn = vi.fn(async (_url: string | URL | Request, _init?: RequestInit) =>
    Response.json(body, { status }),
  );
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("geocode", () => {
  it("resolves a city with its region and country", async () => {
    const fetch = mockFetch(fixture("geocode-lyon.json"));
    const place = await geocode({ name: "Lyon", countryCode: "fr" });
    expect(place).toMatchObject({
      name: "Lyon",
      label: "Lyon, Auvergne-Rhône-Alpes, FR",
      timezone: "Europe/Paris",
    });
    expect(String(fetch.mock.calls[0][0])).toContain("countryCode=FR");
  });

  it("throws LOCATION_NOT_FOUND when nothing matches", async () => {
    mockFetch(fixture("geocode-empty.json"));
    await expect(geocode({ name: "Xyzzyville" })).rejects.toMatchObject({
      code: "LOCATION_NOT_FOUND",
    });
  });
});

describe("getWeather", () => {
  const request = {
    latitude: 45.74906,
    longitude: 4.84789,
    fields: ["temperature_2m_mean", "precipitation_sum"],
    granularity: "daily" as const,
    startDate: "2026-12-04",
    endDate: "2026-12-10",
  };

  it("parses a daily response and rounds the coordinates", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const fetch = mockFetch(fixture("forecast-daily-lyon.json"));
    const data = await getWeather(request);
    expect(data.timezone).toBe("Europe/Paris");
    expect(data.time).toHaveLength(7);
    expect(data.values.temperature_2m_mean).toHaveLength(7);
    const url = String(fetch.mock.calls[0][0]);
    expect(url).toContain("latitude=45.75");
    expect(url).toContain("daily=temperature_2m_mean%2Cprecipitation_sum");
  });

  it("parses an hourly response", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    mockFetch(fixture("forecast-hourly-lyon.json"));
    const data = await getWeather({
      ...request,
      fields: ["temperature_2m"],
      granularity: "hourly",
    });
    expect(data.time[0]).toBe("2026-12-05T00:00");
    expect(data.values.temperature_2m).toHaveLength(48);
  });

  it("turns an API error into UPSTREAM_ERROR", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockFetch(fixture("forecast-error.json"), 400);
    const error = await getWeather(request).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(WeatherError);
    expect(error).toMatchObject({ code: "UPSTREAM_ERROR" });
  });
});
