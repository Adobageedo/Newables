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

// Geocoding first, then the forecast: answer by host.
function mockOpenMeteo(forecast: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string | URL | Request) =>
      String(url).includes("geocoding")
        ? Response.json(fixture("geocode-lyon.json"))
        : Response.json(forecast),
    ),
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
      periods: [{ startDate: "2025-01-01", endDate: "2025-01-07" }],
    };

    await expect(
      showWeatherChart(old, { writer, toolCallId: "call-2", now }),
    ).rejects.toMatchObject({ code: "TOO_OLD" });
    expect(write).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledOnce(); // geocoding only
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
