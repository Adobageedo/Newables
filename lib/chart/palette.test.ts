import { describe, expect, it } from "vitest";
import { CHART_COLORS, seriesColor } from "./palette";

describe("seriesColor", () => {
  it("follows the DESIGN.md order with token references only", () => {
    expect(CHART_COLORS).toEqual(
      [1, 2, 3, 4, 5].map((n) => `var(--chart-${n})`),
    );
    expect(seriesColor(0)).toBe("var(--chart-1)");
    expect(seriesColor(4)).toBe("var(--chart-5)");
  });

  it("starts again past the five colours (up to 10 series)", () => {
    expect(seriesColor(5)).toBe("var(--chart-1)");
  });
});
