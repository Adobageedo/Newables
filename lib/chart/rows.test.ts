import { describe, expect, it } from "vitest";
import { describeChart, formatTick, formatX } from "./format";
import { forecastStart, hourlyTicks, mergeSeries } from "./rows";
import type { ChartSpec } from "./schema";

const base: ChartSpec = {
  title: "Lyon et Paris",
  xAxis: { kind: "time", granularity: "daily", label: "Jour" },
  yAxes: [{ id: "left", label: "Température (°C)", unit: "°C" }],
  series: [
    {
      name: "Lyon",
      type: "range",
      yAxisId: "left",
      unit: "°C",
      forecastFrom: "2026-12-06",
      points: [
        { x: "2026-12-06", y: 2, low: 1, high: 3 },
        { x: "2026-12-05", y: 4, low: null, high: 5 },
      ],
    },
    {
      name: "Paris",
      type: "line",
      yAxisId: "left",
      unit: "°C",
      points: [{ x: "2026-12-07", y: 6 }],
    },
  ],
  caption: "Open-Meteo Forecast",
};

describe("mergeSeries", () => {
  it("merges series into sorted rows, with bands", () => {
    const rows = mergeSeries(base);
    expect(rows.map((r) => r.x)).toEqual([
      "2026-12-05",
      "2026-12-06",
      "2026-12-07",
    ]);
    expect(rows[1]).toMatchObject({
      values: { s0: 2 },
      bands: { s0: [1, 3] },
    });
    // An incomplete band is not drawn.
    expect(rows[0].bands.s0).toBeNull();
    expect(rows[2].values).toEqual({ s1: 6 });
    expect(forecastStart(base, rows)).toBe("2026-12-06");
  });

  it("shades the gap between two compared periods", () => {
    const spec: ChartSpec = {
      ...base,
      xAxis: {
        kind: "period-day",
        granularity: "daily",
        label: "Jour de la période",
      },
      series: [
        {
          name: "A",
          type: "line",
          yAxisId: "left",
          unit: "°C",
          points: [{ x: "J1", y: 5, t: "2026-11-29" }],
        },
        {
          name: "B",
          type: "line",
          yAxisId: "left",
          unit: "°C",
          points: [{ x: "J1", y: 2, t: "2026-12-06" }],
        },
      ],
      periods: [
        {
          label: "A",
          start: "2026-11-29",
          end: "2026-11-29",
          mean: 5,
          forecast: false,
        },
        {
          label: "B",
          start: "2026-12-06",
          end: "2026-12-06",
          mean: 2,
          forecast: true,
        },
      ],
    };
    const [row] = mergeSeries(spec);
    expect(row.gap).toEqual([2, 5]);
    expect(formatX(row, spec.xAxis)).toBe("J1 · dimanche 29 novembre");
  });
});

describe("formatting", () => {
  const hourly = {
    kind: "time",
    granularity: "hourly",
    label: "Heure",
  } as const;

  it("labels ticks by day, and by hour inside a day", () => {
    expect(formatTick("2026-12-07", base.xAxis)).toBe("lun. 7");
    expect(formatTick("2026-12-07T00:00", hourly)).toBe("lun. 7");
    expect(formatTick("2026-12-07T06:00", hourly)).toBe("06 h");
  });

  it("puts an hourly tick every 6 hours", () => {
    const rows = ["00", "03", "06", "12", "13"].map((h) => ({
      x: `2026-12-07T${h}:00`,
      values: {},
      bands: {},
    }));
    expect(hourlyTicks(rows).map((x) => x.slice(11, 13))).toEqual([
      "00",
      "06",
      "12",
    ]);
  });

  it("describes the chart for screen readers", () => {
    expect(describeChart(base)).toBe(
      "Lyon et Paris. Lyon : de 1 °C à 5 °C. Paris : de 6 °C à 6 °C. Open-Meteo Forecast",
    );
  });
});
