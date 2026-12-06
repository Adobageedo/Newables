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
    today: "2026-12-04", // all forecast: one call
  };

  it("parses a daily response and rounds the coordinates", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const fetch = mockFetch(fixture("forecast-daily-lyon.json"));
    const data = await getWeather(request);
    expect(data.timezone).toBe("Europe/Paris");
    expect(data.time).toHaveLength(7);
    expect(data.values.temperature_2m_mean).toHaveLength(7);
    expect(fetch).toHaveBeenCalledOnce();
    const url = String(fetch.mock.calls[0][0]);
    expect(url).toContain("api.open-meteo.com/v1/forecast");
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

  it("joins the archive (older days) and the forecast (last 30 days)", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const fetch = vi.fn(async (url: string | URL | Request) => {
      const archive = String(url).includes("archive-api");
      return Response.json({
        timezone: "Europe/Paris",
        daily: archive
          ? { time: ["2026-11-04", "2026-11-05"], temperature_2m_mean: [1, 2] }
          : { time: ["2026-11-06", "2026-11-07"], temperature_2m_mean: [3, 4] },
      });
    });
    vi.stubGlobal("fetch", fetch);

    const data = await getWeather({
      ...request,
      fields: ["temperature_2m_mean"],
      startDate: "2026-11-04",
      endDate: "2026-11-07",
      today: "2026-12-06", // boundary: 6 Nov
    });

    const urls = fetch.mock.calls.map(([url]) => String(url));
    expect(urls[0]).toContain("archive-api.open-meteo.com/v1/archive");
    expect(urls[0]).toContain("start_date=2026-11-04&end_date=2026-11-05");
    expect(urls[1]).toContain("api.open-meteo.com/v1/forecast");
    expect(urls[1]).toContain("start_date=2026-11-06&end_date=2026-11-07");
    expect(data.time).toEqual([
      "2026-11-04",
      "2026-11-05",
      "2026-11-06",
      "2026-11-07",
    ]);
    expect(data.values.temperature_2m_mean).toEqual([1, 2, 3, 4]);
  });

  it("tries a failed request once more", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(
        Response.json(fixture("forecast-daily-lyon.json")),
      );
    vi.stubGlobal("fetch", fetch);

    const data = await getWeather(request);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(data.time).toHaveLength(7);
  });

  it("gives up after two network failures", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetch = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    vi.stubGlobal("fetch", fetch);

    const error = await getWeather(request).catch((e: unknown) => e);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(error).toMatchObject({ code: "UPSTREAM_ERROR" });
  });

  it("turns an API error into UPSTREAM_ERROR", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetch = mockFetch(fixture("forecast-error.json"), 400);
    const error = await getWeather(request).catch((e: unknown) => e);
    expect(fetch).toHaveBeenCalledOnce(); // the API answered: no retry
    expect(error).toBeInstanceOf(WeatherError);
    expect(error).toMatchObject({ code: "UPSTREAM_ERROR" });
  });
});
