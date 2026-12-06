import { MAX_POINTS } from "@/lib/chart/schema";
import { round } from "./stats";

type Point = {
  x: string;
  y: number | null;
  low?: number | null;
  high?: number | null;
  t?: string;
};

const total = (values: (number | null | undefined)[], average: boolean) => {
  const known = values.filter((v): v is number => v != null);
  if (known.length === 0) return null;
  const sum = known.reduce((a, b) => a + b, 0);
  return round(average ? sum / known.length : sum);
};

const extreme = (
  values: (number | null | undefined)[],
  pick: typeof Math.min,
) => {
  const known = values.filter((v): v is number => v != null);
  return known.length ? pick(...known) : null;
};

/**
 * Keeps at most `max` points: the first and last points as they are, the
 * points in between merged by buckets (each bucket takes the x of its first
 * point). Averaged, except a cumulative variable (rain), which is summed so
 * the total stays right. A band keeps its extremes: min of the lows, max of
 * the highs. A safety net: the server already asks for daily values beyond
 * MAX_HOURLY_DAYS (lib/chart/request.ts), which stays under `max`.
 */
export function downsample<P extends Point>(
  points: P[],
  max = MAX_POINTS,
  cumulative = false,
): P[] {
  if (points.length <= max) return points;
  const inner = points.slice(1, -1);
  const buckets = max - 2;
  const result: P[] = [points[0]];
  for (let b = 0; b < buckets; b++) {
    const from = Math.floor((b * inner.length) / buckets);
    const to = Math.floor(((b + 1) * inner.length) / buckets);
    const bucket = inner.slice(from, to);
    if (bucket.length === 0) continue;
    const merged: P = {
      ...bucket[0],
      y: total(
        bucket.map((p) => p.y),
        !cumulative,
      ),
    };
    if ("low" in bucket[0]) {
      merged.low = extreme(
        bucket.map((p) => p.low),
        Math.min,
      );
      merged.high = extreme(
        bucket.map((p) => p.high),
        Math.max,
      );
    }
    result.push(merged);
  }
  result.push(points[points.length - 1]);
  return result;
}
