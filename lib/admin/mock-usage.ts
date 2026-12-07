import { addDays, parseDay } from "@/lib/weather/date-range";
import type { DailyUsage, UserUsage } from "./usage";

/*
 * Fictional data for the admin dashboard: there is no backend yet. Names and
 * e-mails are invented. The series are deterministic (no Math.random), so the
 * page and the tests always see the same numbers.
 */

/** Fixed "today" of the mock, so the month-to-date stays meaningful. */
export const MOCK_TODAY = "2026-12-07";

const DAYS = 30;
const OUTPUT_SHARE = 0.18; // the answer is short, the context is long
const TOKENS_PER_REQUEST = 2200;

/**
 * Thirty days of usage ending on MOCK_TODAY: about `perDay` tokens on a
 * weekday, a fifth of it on weekends, with a small wave so days differ.
 */
function series(perDay: number, seed: number): DailyUsage[] {
  return Array.from({ length: DAYS }, (_, i) => {
    const date = addDays(MOCK_TODAY, i - DAYS + 1);
    const weekday = parseDay(date).getUTCDay();
    const weekend = weekday === 0 || weekday === 6;
    const wave = 1 + 0.15 * Math.sin(seed + i * 1.7);
    const total = Math.round(perDay * (weekend ? 0.2 : 1) * wave);
    const outputTokens = Math.round(total * OUTPUT_SHARE);
    return {
      date,
      inputTokens: total - outputTokens,
      outputTokens,
      requests: Math.round(total / TOKENS_PER_REQUEST),
    };
  });
}

/** No activity at all over the 30 days. */
const idle = (): DailyUsage[] =>
  series(0, 0).map((d) => ({ ...d, inputTokens: 0, outputTokens: 0 }));

export const MOCK_USERS: UserUsage[] = [
  {
    id: "u1",
    name: "Claire Martin",
    email: "c.martin@exemple.fr",
    monthlyQuota: 200_000,
    suspended: false,
    daily: series(22_000, 1),
  },
  {
    id: "u2",
    name: "Julien Petit",
    email: "j.petit@exemple.fr",
    monthlyQuota: 150_000,
    suspended: false,
    daily: series(31_000, 2),
  },
  {
    id: "u3",
    name: "Sofia Benali",
    email: "s.benali@exemple.fr",
    monthlyQuota: 200_000,
    suspended: false,
    daily: series(15_000, 3),
  },
  {
    id: "u4",
    name: "Marc Lefèvre",
    email: "m.lefevre@exemple.fr",
    monthlyQuota: 160_000,
    suspended: false,
    daily: series(25_000, 4),
  },
  {
    id: "u5",
    name: "Inès Moreau",
    email: "i.moreau@exemple.fr",
    monthlyQuota: 90_000,
    suspended: false,
    daily: series(5_000, 5),
  },
  {
    id: "u6",
    name: "Thomas Girard",
    email: "t.girard@exemple.fr",
    monthlyQuota: 90_000,
    suspended: true,
    daily: idle(),
  },
  {
    id: "u7",
    name: "Léa Fontaine",
    email: "l.fontaine@exemple.fr",
    monthlyQuota: 90_000,
    suspended: false,
    daily: series(14_000, 7),
  },
  {
    id: "u8",
    name: "Hugo Bernard",
    email: "h.bernard@exemple.fr",
    monthlyQuota: 200_000,
    suspended: false,
    daily: series(3_000, 8),
  },
];
