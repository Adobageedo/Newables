import { addDays, parseDay } from "@/lib/weather/date-range";

/*
 * Admin view of token consumption: pure functions over per-user daily usage.
 * The shape mirrors what a GROUP BY day over usage_events would return, so the
 * mock data (mock-usage.ts) can later be swapped for a real query.
 */

export type DailyUsage = {
  date: string; // YYYY-MM-DD
  inputTokens: number;
  outputTokens: number;
  requests: number;
};

export type UserUsage = {
  id: string;
  name: string;
  email: string;
  /** Tokens allowed per calendar month. */
  monthlyQuota: number;
  suspended: boolean;
  daily: DailyUsage[];
};

export type Totals = Omit<DailyUsage, "date">;

export const PERIODS = {
  "7d": "7 jours",
  "30d": "30 jours",
  month: "Ce mois",
} as const;
export type Period = keyof typeof PERIODS;

/** From this share of the monthly quota, a user is flagged. */
export const ALERT_RATIO = 0.8;

export type QuotaStatus = "ok" | "near" | "over" | "suspended";

/**
 * Indicative price per million tokens, in US dollars. Placeholder for the
 * mock: replace with the model's price list before showing real costs.
 */
const PRICE_PER_MILLION = { input: 3, output: 15 };

/** First day (YYYY-MM-DD) of a period ending today, today included. */
export function periodStart(period: Period, today: string): string {
  if (period === "month") return `${today.slice(0, 7)}-01`;
  return addDays(today, period === "7d" ? -6 : -29);
}

export function daysIn(
  daily: DailyUsage[],
  from: string,
  today: string,
): DailyUsage[] {
  return daily.filter((d) => d.date >= from && d.date <= today);
}

export function sumUsage(days: DailyUsage[]): Totals {
  return days.reduce<Totals>(
    (sum, d) => ({
      inputTokens: sum.inputTokens + d.inputTokens,
      outputTokens: sum.outputTokens + d.outputTokens,
      requests: sum.requests + d.requests,
    }),
    { inputTokens: 0, outputTokens: 0, requests: 0 },
  );
}

export const totalTokens = (t: Totals) => t.inputTokens + t.outputTokens;

export function estimateCost(t: Totals): number {
  return (
    (t.inputTokens * PRICE_PER_MILLION.input +
      t.outputTokens * PRICE_PER_MILLION.output) /
    1_000_000
  );
}

/** Quotas are monthly: the status always reads the current month. */
export function quotaStatus(used: number, user: UserUsage): QuotaStatus {
  if (user.suspended) return "suspended";
  const ratio = used / user.monthlyQuota;
  if (ratio > 1) return "over";
  if (ratio >= ALERT_RATIO) return "near";
  return "ok";
}

export type UserRow = {
  user: UserUsage;
  /** Tokens used this month, against the monthly quota. */
  monthTokens: number;
  quotaRatio: number;
  status: QuotaStatus;
  /** Usage over the selected period. */
  period: Totals;
  cost: number;
  /** Last day with at least one request, or null. */
  lastActive: string | null;
};

export function userRow(
  user: UserUsage,
  period: Period,
  today: string,
): UserRow {
  const monthTokens = totalTokens(
    sumUsage(daysIn(user.daily, periodStart("month", today), today)),
  );
  const totals = sumUsage(
    daysIn(user.daily, periodStart(period, today), today),
  );
  const active = user.daily.filter((d) => d.requests > 0 && d.date <= today);
  return {
    user,
    monthTokens,
    quotaRatio: monthTokens / user.monthlyQuota,
    status: quotaStatus(monthTokens, user),
    period: totals,
    cost: estimateCost(totals),
    lastActive: active.at(-1)?.date ?? null,
  };
}

/** Sum of every user's usage, one entry per day of the period. */
export function dailyTotals(
  users: UserUsage[],
  period: Period,
  today: string,
): DailyUsage[] {
  const from = periodStart(period, today);
  const days: DailyUsage[] = [];
  for (let date = from; date <= today; date = addDays(date, 1)) {
    const sameDay = users.flatMap((u) =>
      u.daily.filter((d) => d.date === date),
    );
    days.push({ date, ...sumUsage(sameDay) });
  }
  return days;
}

/** Case- and accent-insensitive match on name or e-mail. */
export function matchesQuery(user: UserUsage, query: string): boolean {
  const fold = (s: string) =>
    s
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const q = fold(query.trim());
  return fold(user.name).includes(q) || fold(user.email).includes(q);
}

/** CSV of the rows, raw numbers (no formatting) so a spreadsheet can sum them. */
export function usersCsv(rows: UserRow[]): string {
  const header = [
    "nom",
    "email",
    "jetons_mois",
    "quota_mensuel",
    "statut",
    "requetes_periode",
    "cout_usd",
    "derniere_activite",
  ];
  const quote = (value: string | number) =>
    `"${String(value).replaceAll('"', '""')}"`;
  const lines = rows.map((r) =>
    [
      r.user.name,
      r.user.email,
      r.monthTokens,
      r.user.monthlyQuota,
      r.status,
      r.period.requests,
      r.cost.toFixed(2),
      r.lastActive ?? "",
    ]
      .map(quote)
      .join(","),
  );
  return [header.join(","), ...lines].join("\n");
}

// French labels. Dates are UTC days (parseDay), like the weather charts.

const COMPACT = new Intl.NumberFormat("fr-FR", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const INTEGER = new Intl.NumberFormat("fr-FR");
const USD = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "USD",
});
const PERCENT = new Intl.NumberFormat("fr-FR", { style: "percent" });
const SHORT_DAY = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "468 k", "2,1 M". */
export const formatTokens = (n: number) => COMPACT.format(n);
export const formatInteger = (n: number) => INTEGER.format(n);
export const formatUsd = (n: number) => USD.format(n);
export const formatPercent = (ratio: number) => PERCENT.format(ratio);
/** "7 déc." */
export const formatShortDay = (date: string) =>
  SHORT_DAY.format(parseDay(date));
