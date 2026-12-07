import { describe, expect, it } from "vitest";
import { MOCK_TODAY, MOCK_USERS } from "./mock-usage";
import {
  dailyTotals,
  estimateCost,
  matchesQuery,
  periodStart,
  quotaStatus,
  sumUsage,
  userRow,
  usersCsv,
  type UserUsage,
} from "./usage";

const day = (date: string, input: number, output: number, requests = 1) => ({
  date,
  inputTokens: input,
  outputTokens: output,
  requests,
});

const user = (over: Partial<UserUsage> = {}): UserUsage => ({
  id: "u",
  name: "Inès Moreau",
  email: "i.moreau@exemple.fr",
  monthlyQuota: 1000,
  suspended: false,
  daily: [],
  ...over,
});

describe("periodStart", () => {
  it("counts today in the 7 and 30 day windows", () => {
    expect(periodStart("7d", "2026-12-07")).toBe("2026-12-01");
    expect(periodStart("30d", "2026-12-07")).toBe("2026-11-08");
  });

  it("starts the month on its first day", () => {
    expect(periodStart("month", "2026-12-07")).toBe("2026-12-01");
  });
});

describe("quotaStatus", () => {
  it("flags from 80 % and past 100 %", () => {
    expect(quotaStatus(799, user())).toBe("ok");
    expect(quotaStatus(800, user())).toBe("near");
    expect(quotaStatus(1000, user())).toBe("near");
    expect(quotaStatus(1001, user())).toBe("over");
  });

  it("puts suspension before consumption", () => {
    expect(quotaStatus(5000, user({ suspended: true }))).toBe("suspended");
  });
});

describe("userRow", () => {
  const u = user({
    daily: [
      day("2026-11-30", 900, 100), // last month: not in the quota
      day("2026-12-01", 400, 100),
      day("2026-12-07", 300, 50),
      day("2026-12-08", 999, 999), // after today: ignored
    ],
  });

  it("reads the quota on the month, the totals on the period", () => {
    const row = userRow(u, "30d", "2026-12-07");
    expect(row.monthTokens).toBe(850);
    expect(row.status).toBe("near");
    expect(row.period).toEqual({
      inputTokens: 1600,
      outputTokens: 250,
      requests: 3,
    });
  });

  it("keeps the last day with a request", () => {
    expect(userRow(u, "7d", "2026-12-07").lastActive).toBe("2026-12-07");
    expect(userRow(user(), "7d", "2026-12-07").lastActive).toBeNull();
  });
});

describe("dailyTotals", () => {
  it("returns every day of the period, zero when nobody asked", () => {
    const a = user({ daily: [day("2026-12-06", 10, 1)] });
    const b = user({
      daily: [day("2026-12-06", 5, 1), day("2026-12-07", 1, 1)],
    });
    const days = dailyTotals([a, b], "7d", "2026-12-07");
    expect(days).toHaveLength(7);
    expect(days[0]).toEqual(day("2026-12-01", 0, 0, 0));
    expect(days.at(-2)).toEqual(day("2026-12-06", 15, 2, 2));
  });
});

describe("estimateCost", () => {
  it("prices output tokens higher than input tokens", () => {
    const input = estimateCost(sumUsage([day("d", 1_000_000, 0)]));
    const output = estimateCost(sumUsage([day("d", 0, 1_000_000)]));
    expect(output).toBeGreaterThan(input);
  });
});

describe("matchesQuery", () => {
  it("ignores case and accents, and searches the e-mail", () => {
    expect(matchesQuery(user(), "ines")).toBe(true);
    expect(matchesQuery(user(), "MOREAU@")).toBe(true);
    expect(matchesQuery(user(), "martin")).toBe(false);
  });
});

describe("usersCsv", () => {
  it("writes one quoted line per row after the header", () => {
    const row = userRow(
      user({ name: 'Inès "la" Moreau', daily: [day("2026-12-02", 400, 100)] }),
      "month",
      "2026-12-07",
    );
    const [header, line] = usersCsv([row]).split("\n");
    expect(header.split(",")).toContain("jetons_mois");
    expect(line).toBe(
      '"Inès ""la"" Moreau","i.moreau@exemple.fr","500","1000","ok","1","0.00","2026-12-02"',
    );
  });
});

describe("mock data", () => {
  it("shows every status at least once", () => {
    const statuses = MOCK_USERS.map(
      (u) => userRow(u, "month", MOCK_TODAY).status,
    );
    expect(new Set(statuses)).toEqual(
      new Set(["ok", "near", "over", "suspended"]),
    );
  });
});
