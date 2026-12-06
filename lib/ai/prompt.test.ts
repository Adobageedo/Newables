import { describe, expect, it } from "vitest";
import { buildSystemPrompt } from "./prompt";

describe("buildSystemPrompt", () => {
  it("states today's date and weekday", () => {
    const prompt = buildSystemPrompt(new Date("2026-12-06T12:00:00Z"));
    expect(prompt).toContain("2026-12-06");
    expect(prompt).toContain("Sunday");
  });
});

describe("buildSystemPrompt window", () => {
  it("states the supported date window", () => {
    const prompt = buildSystemPrompt(new Date("2026-12-06T12:00:00Z"));
    expect(prompt).toContain("2026-09-05");
    expect(prompt).toContain("2026-12-21");
  });
});
