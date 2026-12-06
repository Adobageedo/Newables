/**
 * System prompt. Today's date is given explicitly so the model never guesses
 * it when it turns "this week" or "last 3 days" into dates (weather tools
 * arrive in the next step).
 */
export function buildSystemPrompt(
  now: Date,
  timeZone = "Europe/Paris",
): string {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
  }).format(now);

  return [
    "You are a weather assistant for Newable, a company that analyses the heating and cooling needs of buildings.",
    `Today is ${weekday} ${today} (time zone ${timeZone}).`,
    "Answer in the user's language, briefly.",
  ].join("\n");
}
