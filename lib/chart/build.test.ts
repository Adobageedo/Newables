import { describe, expect, it } from "vitest";
import { chartSpecSchema } from "./schema";
import { buildChartSpec, type ChartInput } from "./build";
import {
  chartRequestSchema,
  resolveGranularity,
  type ChartRequest,
} from "./request";

const lyon = {
  name: "Lyon",
  label: "Lyon, Auvergne-Rhône-Alpes, FR",
  latitude: 45.75,
  longitude: 4.85,
  timezone: "Europe/Paris",
};
const paris = { ...lyon, name: "Paris", label: "Paris, Île-de-France, FR" };
const days = ["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07"];
const now = { date: "2026-12-06", hour: "2026-12-06T14:00" };

function request(overrides: Partial<ChartRequest>): ChartRequest {
  return chartRequestSchema.parse({
    locations: [{ name: "Lyon" }],
    periods: [{ startDate: days[0], endDate: days[3] }],
    granularity: "daily",
    variables: ["temperature"],
    aggregate: "none",
    chart: { type: "line", title: "Température à Lyon" },
    ...overrides,
  });
}

function daily(values: Record<string, (number | null)[]>, time = days) {
  return { time, values, timezone: "Europe/Paris" };
}

function build(input: Partial<ChartInput> & { request: ChartRequest }) {
  const result = buildChartSpec({
    granularity: "daily",
    places: [lyon],
    data: [[daily({ temperature_2m_mean: [6, 4, 2, 1] })]],
    now: [now],
    ...input,
  });
  // The output must always match the shared contract.
  chartSpecSchema.parse(result.spec);
  return result;
}

describe("chartRequestSchema", () => {
  it("refuses two periods for several places", () => {
    const result = chartRequestSchema.safeParse({
      ...request({}),
      locations: [{ name: "Lyon" }, { name: "Paris" }],
      periods: [
        { startDate: days[0], endDate: days[1] },
        { startDate: days[2], endDate: days[3] },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("sums precipitation only", () => {
    const sum = (variables: ChartRequest["variables"]) =>
      chartRequestSchema.safeParse({
        ...request({}),
        variables,
        aggregate: "sum",
        chart: { type: "bar", title: "Cumul" },
      }).success;
    expect(sum(["precipitation"])).toBe(true);
    expect(sum(["temperature"])).toBe(false);
  });

  it("keeps the range chart for the temperature only", () => {
    const result = chartRequestSchema.safeParse({
      ...request({}),
      variables: ["precipitation"],
      chart: { type: "range", title: "Pluie" },
    });
    expect(result.success).toBe(false);
  });
});

describe("buildChartSpec", () => {
  it("builds one daily series with its forecast start and stats", () => {
    const { spec, summary } = build({ request: request({}) });
    expect(spec.xAxis).toMatchObject({ kind: "time", label: "Jour" });
    expect(spec.yAxes).toEqual([
      { id: "left", label: "Température (°C)", unit: "°C" },
    ]);
    expect(spec.series[0]).toMatchObject({
      name: "Lyon",
      forecastFrom: "2026-12-06",
    });
    expect(spec.caption).toBe("Données Open-Meteo");
    expect(summary.series[0]).toMatchObject({
      min: 1,
      minAt: "2026-12-07",
      max: 6,
      maxAt: "2026-12-04",
      mean: 3.3,
    });
  });

  it("builds a min–max band from the three daily fields", () => {
    const { spec, summary } = build({
      request: request({ chart: { type: "range", title: "Lyon" } }),
      data: [
        [
          daily({
            temperature_2m_min: [4, 2, 1, 0],
            temperature_2m_mean: [6, 4, 2, 1],
            temperature_2m_max: [9, 5, 3, 3],
          }),
        ],
      ],
    });
    expect(spec.series[0].type).toBe("range");
    expect(spec.series[0].points[0]).toEqual({
      x: "2026-12-04",
      y: 6,
      low: 4,
      high: 9,
    });
    // The extremes come from the band, not from the mean.
    expect(summary.series[0]).toMatchObject({ min: 0, max: 9 });
  });

  it("puts two units on two axes, each with its usual form", () => {
    const { spec, summary } = build({
      request: request({ variables: ["temperature", "precipitation"] }),
      data: [
        [
          daily({
            temperature_2m_mean: [6, 4, 2, 1],
            precipitation_sum: [0, 1.5, 0, 2],
          }),
        ],
      ],
    });
    expect(spec.yAxes.map((a) => a.label)).toEqual([
      "Température (°C)",
      "Pluie (mm / jour)",
    ]);
    expect(spec.series.map((s) => [s.name, s.type, s.yAxisId])).toEqual([
      ["Température", "line", "left"],
      ["Pluie", "bar", "right"],
    ]);
    expect(summary.series[1].sum).toBe(3.5);
  });

  it("ranks places for an aggregate", () => {
    const { spec, summary } = build({
      request: request({
        locations: [{ name: "Lyon" }, { name: "Paris" }],
        aggregate: "mean",
        chart: { type: "bar", title: "Ville la plus chaude" },
      }),
      places: [lyon, paris],
      data: [
        [daily({ temperature_2m_mean: [1, 1, 1, 1] })],
        [daily({ temperature_2m_mean: [5, 5, 5, 5] })],
      ],
      now: [now, now],
    });
    expect(spec.xAxis.kind).toBe("category");
    expect(spec.yAxes[0].label).toBe("Température (°C, moyenne)");
    expect(spec.series[0].points.map((p) => [p.x, p.y])).toEqual([
      ["Paris", 5],
      ["Lyon", 1],
    ]);
    // The model gets every place's value, to name them all.
    expect(summary.series[0].values).toEqual([
      { x: "Paris", y: 5 },
      { x: "Lyon", y: 1 },
    ]);
  });

  it("compares two periods on a relative axis", () => {
    const { spec, summary } = build({
      request: request({
        periods: [
          { startDate: "2026-11-29", endDate: "2026-11-30" },
          { startDate: "2026-12-06", endDate: "2026-12-07" },
        ],
      }),
      data: [
        [
          daily({ temperature_2m_mean: [3, 5] }, ["2026-11-29", "2026-11-30"]),
          daily({ temperature_2m_mean: [1, 2] }, ["2026-12-06", "2026-12-07"]),
        ],
      ],
    });
    expect(spec.xAxis.kind).toBe("period-day");
    expect(spec.series[1].points[0]).toMatchObject({
      x: "J1",
      t: "2026-12-06",
    });
    expect(spec.series[0].forecastFrom).toBeUndefined();
    expect(spec.series[1].forecastFrom).toBe("J1");
    expect(spec.periods?.map((p) => [p.mean, p.forecast])).toEqual([
      [4, false],
      [1.5, true],
    ]);
    expect(summary.comparison).toEqual({
      before: 4,
      after: 1.5,
      difference: -2.5,
    });
  });

  it("drops missing data and says where it starts", () => {
    const { spec, summary } = build({
      request: request({}),
      data: [[daily({ temperature_2m_mean: [null, null, 2, 1] })]],
    });
    expect(spec.series[0].points).toHaveLength(4);
    expect(summary.notes).toContain("pas de données avant le 6 déc. 2026");
  });

  it("throws NO_DATA when every value is missing", () => {
    expect(() =>
      build({
        request: request({}),
        data: [[daily({ temperature_2m_mean: [null, null, null, null] })]],
      }),
    ).toThrow(expect.objectContaining({ code: "NO_DATA" }));
  });
});

describe("axis title of a sum", () => {
  it("is a total, not a rate per hour", () => {
    const { spec } = build({
      request: request({
        locations: [{ name: "Lyon" }, { name: "Paris" }],
        granularity: "hourly",
        variables: ["precipitation"],
        aggregate: "sum",
        chart: { type: "bar", title: "Cumul de pluie" },
      }),
      granularity: "hourly",
      places: [lyon, paris],
      data: [
        [daily({ precipitation: [1, 0, 2, 0] })],
        [daily({ precipitation: [0, 0, 1, 0] })],
      ],
      now: [now, now],
    });
    expect(spec.yAxes[0].label).toBe("Pluie (mm, cumul)");
  });
});

describe("long hourly series", () => {
  // 30 days of hourly rain: 1 mm every hour, one 20 mm storm hour.
  const hours = Array.from({ length: 30 * 24 }, (_, i) =>
    new Date(Date.UTC(2026, 10, 1) + i * 3_600_000).toISOString().slice(0, 16),
  );
  const rain = hours.map((_, i) => (i === 301 ? 20 : 1));
  const rainRequest = request({
    periods: [{ startDate: "2026-11-01", endDate: "2026-11-30" }],
    granularity: "hourly",
    variables: ["precipitation"],
    chart: { type: "bar", title: "Pluie" },
  });

  it("is fetched daily beyond MAX_HOURLY_DAYS", () => {
    expect(resolveGranularity(rainRequest)).toBe("daily");
    const short = request({
      periods: [{ startDate: "2026-12-01", endDate: "2026-12-16" }],
      granularity: "hourly",
    });
    expect(resolveGranularity(short)).toBe("hourly");
  });

  it("gives the model the figures of every point, and keeps the rain total", () => {
    const { spec, summary } = build({
      request: rainRequest,
      granularity: "hourly",
      data: [
        [{ time: hours, values: { precipitation: rain }, timezone: "UTC" }],
      ],
    });
    const total = rain.reduce((a, b) => a + b, 0);
    expect(summary.series[0]).toMatchObject({ sum: total, max: 20 });
    // Downsampled for the chart, but summed: the bars still add up.
    const points = spec.series[0].points;
    expect(points.length).toBeLessThanOrEqual(500);
    expect(points.reduce((a, p) => a + (p.y ?? 0), 0)).toBeCloseTo(total);
  });
});
