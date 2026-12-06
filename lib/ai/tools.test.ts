import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { UIMessageStreamWriter } from "ai";
import { afterEach, describe, expect, it, vi } from "vitest";
import { chartRequestSchema } from "@/lib/chart/request";
import { showWeatherChart } from "./tools";

const fixture = (name: string) =>
  JSON.parse(
    readFileSync(join(__dirname, "../weather/__fixtures__", name), "utf8"),
  );

type Daily = { time: string[] } & Record<string, unknown[]>;

// Geocoding first, then the weather: answer by host. A period that spans
// the boundary is split between the archive and the forecast (D41, D47), so each call
// gets the recorded days between its start_date and end_date.
function mockOpenMeteo(weather: { daily?: Daily }) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string | URL | Request) => {
      const { searchParams } = new URL(String(url));
      if (String(url).includes("geocoding")) {
        return Response.json(fixture("geocode-lyon.json"));
      }
      const daily = weather.daily;
      if (!daily) return Response.json(weather);
      const start = searchParams.get("start_date") ?? "";
      const end = searchParams.get("end_date") ?? "";
      const keep = daily.time.map((t) => t >= start && t <= end);
      const cut = Object.fromEntries(
        Object.entries(daily).map(([key, values]) => [
          key,
          values.filter((_, i) => keep[i]),
        ]),
      );
      return Response.json({ ...weather, daily: cut });
    }),
  );
}

function fakeWriter() {
  const write = vi.fn();
  const writer: UIMessageStreamWriter = {
    write,
    merge: vi.fn(),
    onError: undefined,
  };
  return { writer, write };
}

const request = chartRequestSchema.parse({
  locations: [{ name: "Lyon", countryCode: "FR" }],
  periods: [{ startDate: "2026-12-04", endDate: "2026-12-10" }],
  granularity: "daily",
  variables: ["temperature"],
  aggregate: "none",
  chart: { type: "range", title: "Température à Lyon cette semaine" },
});
const now = new Date("2026-12-06T12:00:00Z");

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("showWeatherChart", () => {
  it("streams the chart to the client and returns only a summary", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    mockOpenMeteo(fixture("forecast-daily-lyon.json"));
    const { writer, write } = fakeWriter();

    const summary = await showWeatherChart(request, {
      writer,
      toolCallId: "call-1",
      now,
    });

    expect(write).toHaveBeenCalledOnce();
    // Geocoding, then the forecast only: recent days come from it too (D47).
    expect(fetch).toHaveBeenCalledTimes(2);
    const part = write.mock.calls[0][0];
    expect(part).toMatchObject({ type: "data-chart", id: "call-1" });
    expect(part.data.series[0].points).toHaveLength(7);
    expect(summary.places).toEqual(["Lyon, Auvergne-Rhône-Alpes, FR"]);
    expect(summary.series[0]).toMatchObject({ min: 0.1, max: 9.2 });
    // The model never gets the points.
    expect(JSON.stringify(summary)).not.toContain("points");
  });

  it("refuses dates older than the window without calling the forecast", async () => {
    mockOpenMeteo({});
    const { writer, write } = fakeWriter();
    const old = {
      ...request,
      periods: [{ startDate: "1939-01-01", endDate: "1939-01-07" }],
    };

    await expect(
      showWeatherChart(old, { writer, toolCallId: "call-2", now }),
    ).rejects.toMatchObject({ code: "TOO_OLD" });
    expect(write).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledOnce(); // geocoding only
  });

  it("stops the window at the forecast end of the place that is behind", async () => {
    // 20:00 UTC: already 7 Dec in Tokyo, still 6 Dec in Honolulu.
    const zones: Record<string, string> = {
      Tokyo: "Asia/Tokyo",
      Honolulu: "Pacific/Honolulu",
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const name = new URL(url).searchParams.get("name") ?? "";
        return Response.json({
          results: [{ name, latitude: 0, longitude: 0, timezone: zones[name] }],
        });
      }),
    );
    const { writer } = fakeWriter();
    const twoZones = {
      ...request,
      locations: [{ name: "Tokyo" }, { name: "Honolulu" }],
      // Last forecast day in Tokyo (7 Dec + 15), one day too far for Honolulu.
      periods: [{ startDate: "2026-12-20", endDate: "2026-12-22" }],
    };

    await expect(
      showWeatherChart(twoZones, {
        writer,
        toolCallId: "c",
        now: new Date("2026-12-06T20:00:00Z"),
      }),
    ).rejects.toMatchObject({ code: "OUT_OF_RANGE" });
    expect(fetch).toHaveBeenCalledTimes(2); // geocoding only
  });

  it("turns an unexpected failure into a safe UPSTREAM_ERROR", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("socket hang up");
      }),
    );
    const { writer } = fakeWriter();

    const error = await showWeatherChart(request, {
      writer,
      toolCallId: "c",
      now,
    }).catch((e: unknown) => e);
    expect(error).toMatchObject({ code: "UPSTREAM_ERROR" });
    expect(String(error)).not.toContain("socket");
  });
});
