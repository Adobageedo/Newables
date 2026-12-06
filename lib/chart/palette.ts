/**
 * Chart series colours, in DESIGN.md order (ink, green, signal, olive, deep
 * green). References to the tokens in app/styles/tokens.css, never values:
 * Recharts accepts CSS variables in `stroke` / `fill`, and the dark theme
 * switches them for free.
 */
export const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

export function seriesColor(index: number): string {
  return CHART_COLORS[index % CHART_COLORS.length];
}
