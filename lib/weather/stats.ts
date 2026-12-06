export type Stats = {
  min: number | null;
  max: number | null;
  mean: number | null;
  sum: number | null;
  count: number;
};

/** Min, max, mean and sum of a series; missing values (null) are ignored. */
export function summarize(values: (number | null)[]): Stats {
  const known = values.filter((v): v is number => v !== null);
  if (known.length === 0) {
    return { min: null, max: null, mean: null, sum: null, count: 0 };
  }
  const sum = known.reduce((total, v) => total + v, 0);
  return {
    min: Math.min(...known),
    max: Math.max(...known),
    mean: round(sum / known.length),
    sum: round(sum),
    count: known.length,
  };
}

/** One decimal, like Open-Meteo. */
export function round(value: number): number {
  return Math.round(value * 10) / 10;
}
